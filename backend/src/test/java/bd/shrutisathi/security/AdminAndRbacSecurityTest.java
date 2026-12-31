package bd.shrutisathi.security;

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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class AdminAndRbacSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private static final java.util.concurrent.atomic.AtomicInteger IP_SEQ =
            new java.util.concurrent.atomic.AtomicInteger(100);

    private User createUser(UserRole role) {
        return userRepository.save(new User("Admin Test User",
                "admin-test-" + UUID.randomUUID() + "@test.local",
                passwordEncoder.encode("TestPass@2026"), "+88017****0000", role, true, false));
    }

    private MockHttpSession loginAs(String email, String password) throws Exception {
        String ip = "10.8." + (IP_SEQ.getAndIncrement() % 250) + ".7";
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr(ip); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    @Test
    void nonAdminCannotAccessAdminEndpoints() throws Exception {
        MockHttpSession authSession = loginAs("authority@shrutisathi.demo", "DemoPass@2026");
        mockMvc.perform(get("/api/v1/admin/users").session(authSession))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/activity-logs").session(authSession))
                .andExpect(status().isForbidden());

        MockHttpSession examineeSession = loginAs("examinee@shrutisathi.demo", "DemoPass@2026");
        mockMvc.perform(get("/api/v1/admin/users").session(examineeSession))
                .andExpect(status().isForbidden());
    }

    @Test
    void activityLogsAreStrictlyScopedByRole() throws Exception {
        MockHttpSession adminSession = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        MockHttpSession authSession = loginAs("authority@shrutisathi.demo", "DemoPass@2026");

        String adminBody = mockMvc.perform(get("/api/v1/authority/dashboard").session(adminSession))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode adminLogs = objectMapper.readTree(adminBody).get("auditLogs");
        assertThat(adminLogs.size()).isGreaterThanOrEqualTo(2);

        String authBody = mockMvc.perform(get("/api/v1/authority/dashboard").session(authSession))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode authLogs = objectMapper.readTree(authBody).get("auditLogs");
        assertThat(authLogs.size()).isGreaterThanOrEqualTo(1);
        for (JsonNode entry : authLogs) {
            assertThat(entry.get("actorEmail").asText()).isEqualTo("authority@shrutisathi.demo");
        }
    }

    @Test
    void adminCanEditEmailAndBlockUnblockUser() throws Exception {
        User staff = createUser(UserRole.ADMIN);
        MockHttpSession adminSession = loginAs(staff.getEmail(), "TestPass@2026");
        mockMvc.perform(patch("/api/v1/admin/users/" + staff.getId())
                        .session(adminSession).contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"SCRIBE\"}"))
                .andExpect(status().isConflict());
        User scribe = createUser(UserRole.SCRIBE);
        UUID id = scribe.getId();

        // Duplicate email must fail with 409
        mockMvc.perform(patch("/api/v1/admin/users/" + id)
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@shrutisathi.demo\"}"))
                .andExpect(status().isConflict());

        // Block user -> login returns 403 (non-demo account; demo accounts are protected)
        mockMvc.perform(patch("/api/v1/admin/users/" + id + "/block")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + scribe.getEmail() + "\",\"password\":\"TestPass@2026\"}"))
                .andExpect(status().isForbidden());

        // Unblock user -> login succeeds again
        mockMvc.perform(patch("/api/v1/admin/users/" + id + "/block")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":false}"))
                .andExpect(status().isOk());

        loginAs(scribe.getEmail(), "TestPass@2026");
    }

    @Test
    void regularUserProfileEndpointCannotModifyEmail() throws Exception {
        User examinee = createUser(UserRole.EXAMINEE);
        MockHttpSession examineeSession = loginAs(examinee.getEmail(), "TestPass@2026");
        String body = mockMvc.perform(patch("/api/v1/users/profile")
                        .session(examineeSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Tasnia Demo\",\"email\":\"hacked@shrutisathi.demo\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(objectMapper.readTree(body).get("email").asText()).isEqualTo(examinee.getEmail());
    }

    @Test
    void policySimulateCoversExtraTimeAndEligibilityRules() throws Exception {
        String ok = mockMvc.perform(post("/api/v1/policies/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"examLevel\":\"SSC\",\"candidateGradeLevel\":8,\"examDurationMinutes\":180}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(objectMapper.readTree(ok).get("extraTimeMinutes").asInt()).isEqualTo(45);
        assertThat(objectMapper.readTree(ok).get("outcome").asText()).isNotEqualTo("REJECTED");

        String rej = mockMvc.perform(post("/api/v1/policies/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"examLevel\":\"SSC\",\"candidateGradeLevel\":9,\"examDurationMinutes\":30}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(objectMapper.readTree(rej).get("extraTimeMinutes").asInt()).isEqualTo(10);
        assertThat(objectMapper.readTree(rej).get("outcome").asText()).isEqualTo("REJECTED");
    }
}
