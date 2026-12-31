package bd.shrutisathi.security;

import bd.shrutisathi.common.security.OriginValidationFilter;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.matching.ScribeMatchingService;
import bd.shrutisathi.policies.EligibilityPolicyService;
import bd.shrutisathi.readiness.ReadinessTask;
import bd.shrutisathi.readiness.ReadinessTaskRepository;
import bd.shrutisathi.readiness.ReadinessTrackerService;
import bd.shrutisathi.safeguarding.GuardianConsentService;
import bd.shrutisathi.scribes.ScribeProfile;
import bd.shrutisathi.scribes.ScribeProfileRepository;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
@Transactional
class AuditHardeningRegressionTest {

    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ScribeProfileRepository scribeProfileRepository;
    @Autowired private ExaminationRequestRepository requestRepository;
    @Autowired private ScribeMatchRepository matchRepository;
    @Autowired private ReadinessTrackerService readinessTrackerService;
    @Autowired private ReadinessTaskRepository readinessTaskRepository;
    @Autowired private ScribeMatchingService matchingService;
    @Autowired private EligibilityPolicyService policyService;
    @Autowired private GuardianConsentService guardianConsentService;
    @Autowired private MockMvc mockMvc;

    @Test
    void originValidationBlocksUntrustedOriginAndAllowsTrustedOrAbsent() throws Exception {
        OriginValidationFilter filter = new OriginValidationFilter("https://shrutisathi.me,http://localhost:3000");

        MockHttpServletRequest evil = new MockHttpServletRequest("POST", "/api/v1/examination-requests");
        evil.addHeader("Origin", "https://evil.example");
        MockHttpServletResponse evilResp = new MockHttpServletResponse();
        filter.doFilter(evil, evilResp, new MockFilterChain());
        assertThat(evilResp.getStatus()).isEqualTo(403);
        assertThat(evilResp.getContentAsString()).contains("INVALID_ORIGIN");

        MockHttpServletRequest trusted = new MockHttpServletRequest("POST", "/api/v1/examination-requests");
        trusted.addHeader("Origin", "https://shrutisathi.me");
        trusted.setContentType(MediaType.APPLICATION_JSON_VALUE);
        MockHttpServletResponse trustedResp = new MockHttpServletResponse();
        filter.doFilter(trusted, trustedResp, new MockFilterChain());
        assertThat(trustedResp.getStatus()).isEqualTo(200);

        MockHttpServletRequest noOrigin = new MockHttpServletRequest("POST", "/api/v1/examination-requests");
        MockHttpServletResponse noOriginResp = new MockHttpServletResponse();
        filter.doFilter(noOrigin, noOriginResp, new MockFilterChain());
        assertThat(noOriginResp.getStatus()).isEqualTo(200);
    }

    @Test
    void adultBackupNeverClearsMinorPrimaryConsentTask() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String pw = passwordEncoder.encode("TestPass@2026");
        User examinee = userRepository.save(new User("Examinee " + suffix, "ex-" + suffix + "@test.local", pw, null, UserRole.EXAMINEE, true, false));
        User minorPrimary = userRepository.save(new User("Minor " + suffix, "min-" + suffix + "@test.local", pw, null, UserRole.SCRIBE, true, false));
        User adultBackup = userRepository.save(new User("Adult " + suffix, "adu-" + suffix + "@test.local", pw, null, UserRole.SCRIBE, true, false));

        scribeProfileRepository.save(new ScribeProfile(
                minorPrimary, "CLASS_8", 8, "Test School", "Bangla", "General Mathematics",
                "Mirpur, Dhaka", LocalDate.now().minusYears(14), "Guardian A", "+8801700-000001",
                "Open", 90, 2, "VERIFIED"));
        scribeProfileRepository.save(new ScribeProfile(
                adultBackup, "CLASS_8", 8, "Adult Evening School", "Bangla", "General Mathematics",
                "Mirpur, Dhaka", LocalDate.now().minusYears(22), null, null,
                "Open", 90, 2, "VERIFIED"));

        ExaminationRequest req = new ExaminationRequest();
        req.setExaminee(examinee);
        req.setPolicyVersion(policyService.getActivePolicyVersion());
        req.setExamLevel("SSC");
        req.setExamName("Consent Test SSC");
        req.setSubject("General Mathematics");
        req.setExamStartsAt(Instant.now().plus(Duration.ofDays(20)));
        req.setDurationMinutes(180);
        req.setExtraTimeMinutes(45);
        req.setCentreName("Test Centre");
        req.setLocationArea("Mirpur, Dhaka");
        req.setPreferredLanguage("Bangla");
        req = requestRepository.save(req);
        readinessTrackerService.initializeTasks(req);

        ScribeMatch primaryMatch = matchingService.nominate(req.getId(), minorPrimary.getId(), "PRIMARY", "Chaperone", examinee);
        assertThat(primaryMatch.isSafeguardingRequired()).isTrue();
        assertThat(primaryMatch.isSafeguardingCleared()).isFalse();

        ScribeMatch backupMatch = matchingService.nominate(req.getId(), adultBackup.getId(), "BACKUP", "Chaperone", examinee);
        assertThat(backupMatch.isSafeguardingRequired()).isFalse();

        ReadinessTask consentTask = readinessTaskRepository.findByRequestIdAndTaskKey(req.getId(), "GUARDIAN_CONSENT").orElseThrow();
        assertThat(consentTask.getStatus())
                .as("Adult backup nomination must NOT complete GUARDIAN_CONSENT while minor primary is pending")
                .isNotEqualTo("COMPLETED");
    }

    @Test
    void guardianConsentSubmissionIsIdempotentForSameDecisionAndRejectsFlip() {
        ExaminationRequest seeded = requestRepository.findAll().stream()
                .filter(r -> r.getExamName().contains("DEMO DATA"))
                .findFirst().orElseThrow();
        ScribeMatch primary = matchRepository.findByRequestIdOrderBySlotTypeAsc(seeded.getId()).stream()
                .filter(m -> "PRIMARY".equals(m.getSlotType()))
                .findFirst().orElseThrow();

        Map<String, Object> issued = guardianConsentService.issueSimulatedGuardianSmsLinkForAdmin(primary);
        String token = (String) issued.get("token");

        Map<String, Object> inspected = guardianConsentService.inspectToken(token);
        assertThat(inspected.get("identityVerificationStatus")).isEqualTo("TOKEN_POSSESSION_ONLY_UNVERIFIED");

        Map<String, Object> first = guardianConsentService.submitConsent(token, true, "OK");
        assertThat(first.get("status")).isEqualTo("APPROVED");

        Map<String, Object> replay = guardianConsentService.submitConsent(token, true, "OK again");
        assertThat(replay.get("status")).isEqualTo("APPROVED");
        assertThat(replay.get("idempotentReplay")).isEqualTo(true);

        assertThatThrownBy(() -> guardianConsentService.submitConsent(token, false, "Flip"))
                .hasMessageContaining("closed");
    }

    @Test
    void matchingScoreStaysWithin100AndVerifiedSpeedBeatsSelfDeclared() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String pw = passwordEncoder.encode("TestPass@2026");
        User examinee = userRepository.save(new User("Ex " + suffix, "ex2-" + suffix + "@test.local", pw, null, UserRole.EXAMINEE, true, false));
        User verifiedFast = userRepository.save(new User("Verified " + suffix, "vf-" + suffix + "@test.local", pw, null, UserRole.SCRIBE, true, false));
        User selfFast = userRepository.save(new User("Self " + suffix, "sf-" + suffix + "@test.local", pw, null, UserRole.SCRIBE, true, false));

        ScribeProfile p1 = new ScribeProfile(verifiedFast, "CLASS_8", 8, "S1", "Bangla", "General Mathematics",
                "Mirpur, Dhaka", LocalDate.now().minusYears(14), "G1", "+8801700-000011", "Open", 100, 5, "VERIFIED");
        p1.setWritingSpeedWpm(32);
        p1.setSpeedVerified(true);
        p1.setSymbolFamiliarity("General Mathematics");
        scribeProfileRepository.save(p1);

        ScribeProfile p2 = new ScribeProfile(selfFast, "CLASS_8", 8, "S2", "Bangla", "General Mathematics",
                "Mirpur, Dhaka", LocalDate.now().minusYears(14), "G2", "+8801700-000012", "Open", 100, 5, "VERIFIED");
        p2.setWritingSpeedWpm(32);
        p2.setSpeedVerified(false);
        p2.setSymbolFamiliarity("General Mathematics");
        scribeProfileRepository.save(p2);

        ExaminationRequest req = new ExaminationRequest();
        req.setExaminee(examinee);
        req.setPolicyVersion(policyService.getActivePolicyVersion());
        req.setExamLevel("SSC");
        req.setExamName("Scoring Test SSC");
        req.setSubject("General Mathematics");
        req.setExamStartsAt(Instant.now().plus(Duration.ofDays(2)));
        req.setDurationMinutes(180);
        req.setExtraTimeMinutes(45);
        req.setCentreName("Test Centre");
        req.setLocationArea("Mirpur, Dhaka");
        req.setPreferredLanguage("Bangla");
        req = requestRepository.save(req);

        List<Map<String, Object>> candidates = matchingService.findCandidates(req);
        Map<String, Object> c1 = candidates.stream().filter(c -> verifiedFast.getId().equals(c.get("scribeUserId"))).findFirst().orElseThrow();
        Map<String, Object> c2 = candidates.stream().filter(c -> selfFast.getId().equals(c.get("scribeUserId"))).findFirst().orElseThrow();

        int s1 = (Integer) c1.get("matchScore");
        int s2 = (Integer) c2.get("matchScore");
        assertThat(s1).isEqualTo(100);
        assertThat(s2).isEqualTo(95);
        assertThat(s1).isGreaterThan(s2);
        assertThat(c1.get("maxPossibleScore")).isEqualTo(100);
        assertThat(c1.get("scoreUnit")).isEqualTo("POINTS_OUT_OF_100");
    }

    @Test
    void examineeEligibleScribesResponseMasksMinorNameSchoolAndAge() throws Exception {
        ExaminationRequest seeded = requestRepository.findAll().stream()
                .filter(r -> r.getExamName().contains("DEMO DATA"))
                .findFirst().orElseThrow();

        MockHttpSession exSession = (MockHttpSession) mockMvc.perform(post("/api/v1/auth/login")
                        .with(r -> { r.setRemoteAddr("10.8.8.1"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"examinee@shrutisathi.demo\",\"password\":\"DemoPass@2026\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);

        String exBody = mockMvc.perform(get("/api/v1/examination-requests/" + seeded.getId() + "/eligible-scribes")
                        .session(exSession))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(exBody).contains("Verified Scribe #").contains("Hidden until nomination");
        assertThat(exBody).doesNotContain("Dhaka Ideal School").doesNotContain("\"under18\"");

        MockHttpSession adminSession = (MockHttpSession) mockMvc.perform(post("/api/v1/auth/login")
                        .with(r -> { r.setRemoteAddr("10.8.8.2"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@shrutisathi.demo\",\"password\":\"DemoPass@2026\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);

        String adminBody = mockMvc.perform(get("/api/v1/examination-requests/" + seeded.getId() + "/eligible-scribes")
                        .session(adminSession))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(adminBody).contains("Dhaka Ideal School");
    }
}
