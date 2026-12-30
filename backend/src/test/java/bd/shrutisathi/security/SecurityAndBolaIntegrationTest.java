package bd.shrutisathi.security;

import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.policies.PolicyVersion;
import bd.shrutisathi.policies.PolicyVersionRepository;
import bd.shrutisathi.sos.SosService;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.MediaType;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
class SecurityAndBolaIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ExaminationRequestRepository requestRepository;
    @Autowired private PolicyVersionRepository policyVersionRepository;
    @Autowired private SosService sosService;

    private static final java.util.concurrent.atomic.AtomicInteger IP_SEQ =
            new java.util.concurrent.atomic.AtomicInteger(50);

    private MockHttpSession loginAs(String email, String password) throws Exception {
        String ip = "10.7." + (IP_SEQ.getAndIncrement() % 250) + ".7";
        var result = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr(ip); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    @Test
    void examineeCannotAccessAuthorityDashboard() throws Exception {
        MockHttpSession session = loginAs("examinee@shrutisathi.demo", "DemoPass@2026");
        mockMvc.perform(get("/api/v1/authority/dashboard").session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void examineeCannotAccessAnotherExamineesRequest() throws Exception {
        User other = userRepository.findByEmailIgnoreCase("other.examinee@shrutisathi.demo")
                .orElseGet(() -> userRepository.save(new User(
                        "Other Student (Test)", "other.examinee@shrutisathi.demo",
                        passwordEncoder.encode("TestPass@2026"), "+88017****9999",
                        UserRole.EXAMINEE, true, true)));

        PolicyVersion pv = policyVersionRepository.findFirstByActiveTrueOrderByEffectiveFromDesc().orElseThrow();
        ExaminationRequest privateReq = new ExaminationRequest();
        privateReq.setExaminee(other);
        privateReq.setPolicyVersion(pv);
        privateReq.setExamLevel("SSC");
        privateReq.setExamName("Private Exam Request");
        privateReq.setSubject("Physics");
        privateReq.setExamStartsAt(Instant.now().plus(Duration.ofDays(10)));
        privateReq.setDurationMinutes(180);
        privateReq.setExtraTimeMinutes(45);
        privateReq.setCentreName("Private Centre");
        privateReq.setLocationArea("Uttara, Dhaka");
        privateReq = requestRepository.save(privateReq);

        MockHttpSession examineeSession = loginAs("examinee@shrutisathi.demo", "DemoPass@2026");
        mockMvc.perform(get("/api/v1/examination-requests/" + privateReq.getId()).session(examineeSession))
                .andExpect(status().isNotFound());
    }

    @Test
    void publicSosEndpointExposesZeroPii() throws Exception {
        User examinee = userRepository.findByEmailIgnoreCase("examinee@shrutisathi.demo").orElseThrow();
        ExaminationRequest req = requestRepository.findByExamineeIdOrderByCreatedAtDesc(examinee.getId()).get(0);

        Map<String, Object> created = sosService.createSosLink(req.getId(), examinee);
        String token = (String) created.get("token");

        String json = mockMvc.perform(get("/api/v1/sos/" + token))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertFalse(json.contains(examinee.getEmail()), "SOS must never expose examinee email");
        assertFalse(json.contains(examinee.getFullName()), "SOS must never expose examinee full name");
        assertFalse(json.contains("1001"), "SOS must never expose examinee phone digits");
        assertFalse(json.toLowerCase().contains("certificate"), "SOS must never expose certificate data");
    }

    @Test
    void authorityCanAccessDashboard() throws Exception {
        MockHttpSession authSession = loginAs("authority@shrutisathi.demo", "DemoPass@2026");
        mockMvc.perform(get("/api/v1/authority/dashboard").session(authSession))
                .andExpect(status().isOk());
    }
}
