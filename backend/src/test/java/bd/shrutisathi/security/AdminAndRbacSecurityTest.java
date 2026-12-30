package bd.shrutisathi.security;

import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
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

    private MockHttpSession loginAs(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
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
        MockHttpSession adminSession = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        User scribe = userRepository.findByEmailIgnoreCase("scribe2@shrutisathi.demo").orElseThrow();
        UUID id = scribe.getId();

        // Duplicate email must fail with 409
        mockMvc.perform(patch("/api/v1/admin/users/" + id)
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@shrutisathi.demo\"}"))
                .andExpect(status().isConflict());

        // Block user -> login returns 403
        mockMvc.perform(patch("/api/v1/admin/users/" + id + "/block")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"scribe2@shrutisathi.demo\",\"password\":\"DemoPass@2026\"}"))
                .andExpect(status().isForbidden());

        // Unblock user -> login succeeds again
        mockMvc.perform(patch("/api/v1/admin/users/" + id + "/block")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":false}"))
                .andExpect(status().isOk());

        loginAs("scribe2@shrutisathi.demo", "DemoPass@2026");
    }

    @Test
    void regularUserProfileEndpointCannotModifyEmail() throws Exception {
        MockHttpSession examineeSession = loginAs("examinee@shrutisathi.demo", "DemoPass@2026");
        String body = mockMvc.perform(patch("/api/v1/users/profile")
                        .session(examineeSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Tasnia Demo\",\"email\":\"hacked@shrutisathi.demo\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(objectMapper.readTree(body).get("email").asText()).isEqualTo("examinee@shrutisathi.demo");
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
