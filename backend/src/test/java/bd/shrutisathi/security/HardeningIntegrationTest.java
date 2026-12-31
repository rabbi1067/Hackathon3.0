package bd.shrutisathi.security;

import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.sos.SosService;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
class HardeningIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ExaminationRequestRepository requestRepository;
    @Autowired private ScribeMatchRepository matchRepository;
    @Autowired private SosService sosService;

    // Unique source IP per login so the shared 20/min auth bucket never flakes.
    private static final AtomicInteger IP_SEQ = new AtomicInteger(1);

    private MockHttpSession loginAs(String email, String password) throws Exception {
        String ip = "10.9." + (IP_SEQ.getAndIncrement() % 250) + ".7";
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr(ip); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(CaptchaTestSupport.loginJson(mockMvc, email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private User createUser(UserRole role) {
        String email = "hardening-" + UUID.randomUUID() + "@test.local";
        return userRepository.save(new User("Hardening Test User", email,
                passwordEncoder.encode("TestPass@2026"), "+88017****0000", role, true, false));
    }

    private ExaminationRequest seededRequest() {
        return requestRepository.findAll().stream()
                .filter(r -> r.getExamName().contains("DEMO DATA"))
                .findFirst().orElseThrow();
    }

    private ScribeMatch seededPrimaryMatch() {
        return matchRepository.findByRequestIdOrderBySlotTypeAsc(seededRequest().getId()).stream()
                .filter(m -> "PRIMARY".equals(m.getSlotType()))
                .findFirst().orElseThrow();
    }

    @Test
    void seededDemoAccountsCannotBeEditedBlockedOrDeleted() throws Exception {
        MockHttpSession admin = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        User demoScribe = userRepository.findByEmailIgnoreCase("scribe@shrutisathi.demo").orElseThrow();

        String patchBody = mockMvc.perform(patch("/api/v1/admin/users/" + demoScribe.getId())
                        .session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Defaced\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isForbidden())
                .andReturn().getResponse().getContentAsString();
        assertThat(patchBody).contains("DEMO_ACCOUNT_PROTECTED");

        mockMvc.perform(patch("/api/v1/admin/users/" + demoScribe.getId() + "/block")
                        .session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":true}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/admin/users/" + demoScribe.getId()).session(admin))
                .andExpect(status().isForbidden());

        // The demo user themself cannot edit the shared profile either.
        MockHttpSession examinee = loginAs("examinee@shrutisathi.demo", "DemoPass@2026");
        mockMvc.perform(patch("/api/v1/users/profile")
                        .session(examinee).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Defaced Name\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/users/profile/avatar")
                        .session(examinee).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dataUrl\":\"data:image/png;base64,iVBORw0KGgo=\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void blockingDeletingOrRoleChangeTakesEffectImmediately() throws Exception {
        // Blocked mid-session -> next authenticated request is refused,
        // while public endpoints still work with the stale session.
        User blockedUser = createUser(UserRole.EXAMINEE);
        MockHttpSession blockedSession = loginAs(blockedUser.getEmail(), "TestPass@2026");
        blockedUser.setBlocked(true);
        userRepository.save(blockedUser);
        mockMvc.perform(get("/api/v1/public/overview").session(blockedSession))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me").session(blockedSession))
                .andExpect(status().isForbidden());

        // Deleted mid-session -> 401.
        User deletedUser = createUser(UserRole.EXAMINEE);
        MockHttpSession deletedSession = loginAs(deletedUser.getEmail(), "TestPass@2026");
        userRepository.delete(deletedUser);
        mockMvc.perform(get("/api/v1/auth/me").session(deletedSession))
                .andExpect(status().isUnauthorized());

        // Role downgrade mid-session -> old-role access lost immediately.
        User authority = createUser(UserRole.AUTHORITY);
        MockHttpSession authoritySession = loginAs(authority.getEmail(), "TestPass@2026");
        mockMvc.perform(get("/api/v1/authority/dashboard").session(authoritySession))
                .andExpect(status().isOk());
        authority.setRole(UserRole.EXAMINEE);
        userRepository.save(authority);
        mockMvc.perform(get("/api/v1/authority/dashboard").session(authoritySession))
                .andExpect(status().isForbidden());
        String me = mockMvc.perform(get("/api/v1/auth/me").session(authoritySession))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(objectMapper.readTree(me).get("role").asText()).isEqualTo("EXAMINEE");
    }

    @Test
    void guardianConsentTokenNeverReachesParticipantsOnlyAdmin() throws Exception {
        ScribeMatch primary = seededPrimaryMatch();
        MockHttpSession examinee = loginAs("examinee@shrutisathi.demo", "DemoPass@2026");

        String participantBody = mockMvc.perform(post("/api/v1/matches/" + primary.getId() + "/consent-link")
                        .session(examinee))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(participantBody).doesNotContain("consentUrl");
        assertThat(participantBody).doesNotContain("\"token\"");
        assertThat(participantBody).doesNotContain("/consent/");

        // Examinee cannot use the admin simulated-SMS endpoint.
        mockMvc.perform(post("/api/v1/admin/guardian-consents/" + primary.getId() + "/simulated-sms-link")
                        .session(examinee))
                .andExpect(status().isForbidden());

        MockHttpSession admin = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        String adminBody = mockMvc.perform(post("/api/v1/admin/guardian-consents/" + primary.getId() + "/simulated-sms-link")
                        .session(admin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode adminJson = objectMapper.readTree(adminBody);
        assertThat(adminJson.get("simulated").asBoolean()).isTrue();
        assertThat(adminJson.get("label").asText()).contains("SIMULATED");
        assertThat(adminJson.get("consentUrl").asText()).contains("/consent/");

        // Admin may also use the matches endpoint; participants still cannot
        // obtain the link through it (asserted above for the examinee).
        String adminViaMatch = mockMvc.perform(post("/api/v1/matches/" + primary.getId() + "/consent-link")
                        .session(admin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(adminViaMatch).contains("consentUrl").contains("SIMULATED");
    }

    @Test
    void sosVolunteerInterestIsPersistedAndAdminListable() throws Exception {
        User examinee = userRepository.findByEmailIgnoreCase("examinee@shrutisathi.demo").orElseThrow();
        Map<String, Object> created = sosService.createSosLink(seededRequest().getId(), examinee);
        String token = (String) created.get("token");
        String volunteerName = "Volunteer " + UUID.randomUUID();

        String body = mockMvc.perform(post("/api/v1/sos/" + token + "/interest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"" + volunteerName + "\",\"gradeLevel\":8,"
                                + "\"institution\":\"Demo School\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode json = objectMapper.readTree(body);
        assertThat(json.get("interestId").asText()).isNotBlank();
        assertThat(json.get("status").asText()).isEqualTo("PENDING_VERIFICATION");
        assertThat(json.get("syntheticDemo").asBoolean()).isTrue();

        MockHttpSession examineeSession = loginAs("examinee@shrutisathi.demo", "DemoPass@2026");
        mockMvc.perform(get("/api/v1/admin/sos-volunteer-interests").session(examineeSession))
                .andExpect(status().isForbidden());

        MockHttpSession admin = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        String listBody = mockMvc.perform(get("/api/v1/admin/sos-volunteer-interests").session(admin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(listBody).contains(volunteerName);
        assertThat(listBody).contains(json.get("interestId").asText());
    }

    @Test
    void adminRequestStatusEnumValidatedAndNoVisitorIpsInDashboards() throws Exception {
        MockHttpSession admin = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        String body = mockMvc.perform(patch("/api/v1/admin/requests/" + seededRequest().getId())
                        .session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"HACKED_STATUS\"}"))
                .andExpect(status().isBadRequest())
                .andReturn().getResponse().getContentAsString();
        assertThat(body).contains("INVALID_STATUS");

        String logs = mockMvc.perform(get("/api/v1/admin/activity-logs").session(admin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(logs).doesNotContain("ipAddress");

        MockHttpSession authority = loginAs("authority@shrutisathi.demo", "DemoPass@2026");
        String dashboard = mockMvc.perform(get("/api/v1/authority/dashboard").session(authority))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(dashboard).doesNotContain("ipAddress");
    }

    @Test
    void lateRequestWarnsAndEvidenceChecklistCompletesWithoutUpload() throws Exception {
        User examinee = createUser(UserRole.EXAMINEE);
        MockHttpSession session = loginAs(examinee.getEmail(), "TestPass@2026");
        Instant examAt = Instant.now().plus(Duration.ofDays(3));

        String body = mockMvc.perform(post("/api/v1/examination-requests")
                        .session(session).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"examLevel\":\"SSC\",\"examName\":\"Late SSC\",\"subject\":\"Mathematics\","
                                + "\"examStartsAt\":\"" + examAt + "\",\"durationMinutes\":180,"
                                + "\"centreName\":\"Demo Centre\",\"locationArea\":\"Mirpur, Dhaka\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode json = objectMapper.readTree(body);
        assertThat(json.get("lateRequestWarning").asBoolean()).isTrue();
        assertThat(json.get("lateRequest").asBoolean()).isTrue();
        assertThat(json.get("disabilityEvidenceStatus").asText()).isEqualTo("OVERDUE");
        assertThat(json.get("lateRequestWarningEn").asText()).contains("7 days");

        Instant latestDue = examAt.minus(Duration.ofDays(7));
        boolean evidenceFound = false;
        for (JsonNode task : json.get("readiness")) {
            assertThat(Instant.parse(task.get("dueAt").asText())).isBeforeOrEqualTo(latestDue);
            if ("DISABILITY_EVIDENCE".equals(task.get("taskKey").asText())) {
                evidenceFound = true;
                assertThat(task.get("titleEn").asText()).contains("Suborno Nagorik");
            }
        }
        assertThat(evidenceFound).isTrue();

        String requestId = json.get("id").asText();
        mockMvc.perform(post("/api/v1/examination-requests/" + requestId + "/readiness/disability-evidence")
                        .session(session).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"evidenceType\":\"CIVIL_SURGEON_CERTIFICATE\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/examination-requests/" + requestId + "/readiness/disability-evidence")
                        .session(session).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"evidenceType\":\"UPLOADED_SCAN\"}"))
                .andExpect(status().isBadRequest());

        // Comfortably early request: no warning.
        String earlyBody = mockMvc.perform(post("/api/v1/examination-requests")
                        .session(session).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"examLevel\":\"SSC\",\"examName\":\"Early SSC\",\"subject\":\"Mathematics\","
                                + "\"examStartsAt\":\"" + Instant.now().plus(Duration.ofDays(30)) + "\","
                                + "\"durationMinutes\":180,\"centreName\":\"Demo Centre\","
                                + "\"locationArea\":\"Mirpur, Dhaka\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        assertThat(objectMapper.readTree(earlyBody).get("lateRequestWarning").asBoolean()).isFalse();
    }

    @Test
    void seededMatchesUseRealScoringAndNoApprovedSeedWithoutApprovedScribe() {
        ExaminationRequest seeded = seededRequest();
        var matches = matchRepository.findByRequestIdOrderBySlotTypeAsc(seeded.getId());
        assertThat(matches).isNotEmpty();
        Pattern points = Pattern.compile("\\(\\+(\\d+)\\)");
        for (ScribeMatch match : matches) {
            int explained = 0;
            Matcher matcher = points.matcher(match.getMatchExplanation());
            while (matcher.find()) explained += Integer.parseInt(matcher.group(1));
            assertThat(match.getMatchScore())
                    .as("seeded %s score must equal the sum of its scoring explanation", match.getSlotType())
                    .isEqualTo(explained)
                    .isPositive();
        }
        if ("APPROVED".equals(seeded.getStatus())) {
            assertThat(matches.stream().anyMatch(m -> "PRIMARY".equals(m.getSlotType())
                    && "APPROVED".equals(m.getStatus()))).isTrue();
        }
    }

    @Test
    void registeredAccountCanEditProfileAndBeModerated() throws Exception {
        String handle = "test" + UUID.randomUUID().toString().substring(0,12);
        var captcha = CaptchaTestSupport.solve(mockMvc);
        var payload = Map.of("handle",handle,"name","Example","password","Example#2026","role","EXAMINEE","captchaToken",captcha.token(),"captchaAnswer",captcha.answer());
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload))).andExpect(status().isCreated());
        var member = loginAs(handle+"@shrutisathi.demo","Example#2026");
        var json = objectMapper.readTree(mockMvc.perform(get("/api/v1/auth/me").session(member))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(json.required("demoAccount").booleanValue()).isFalse();
        mockMvc.perform(patch("/api/v1/users/profile").session(member).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("fullName","Changed alias")))).andExpect(status().isOk());
        var admin = loginAs("admin@shrutisathi.demo","DemoPass@2026");
        var path = "/api/v1/admin/users/"+json.required("id").asText();
        mockMvc.perform(patch(path).session(admin).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("role","ADMIN")))).andExpect(status().isOk());
        assertThat(userRepository.findByEmailIgnoreCase(handle+"@shrutisathi.demo").orElseThrow().getRole()).isEqualTo(UserRole.ADMIN);
        mockMvc.perform(patch(path+"/block").session(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isBadRequest());
        mockMvc.perform(patch(path).session(admin).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("verified",true)))).andExpect(status().isOk());
        mockMvc.perform(patch(path+"/block").session(admin).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("blocked",true)))).andExpect(status().isOk());
        mockMvc.perform(delete(path).session(admin)).andExpect(status().isOk());
    }

    @Test
    void requestWithHistoryAndUnsupportedMediaHaveExplicitErrors() throws Exception {
        var admin = loginAs("admin@shrutisathi.demo","DemoPass@2026");
        mockMvc.perform(delete("/api/v1/admin/requests/"+seededRequest().getId()).session(admin))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.TEXT_PLAIN).content("text"))
                .andExpect(status().isUnsupportedMediaType());
    }
}
