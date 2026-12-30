package bd.shrutisathi.security;

import bd.shrutisathi.audit.AuditService;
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
    @Autowired private AuditService auditService;
    @Autowired private PasswordEncoder passwordEncoder;

    private MockHttpSession loginAs(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private User createTempUser(String prefix, UserRole role) {
        String email = prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@shrutisathi.test";
        return userRepository.save(new User(
                "Temp Test User",
                email,
                passwordEncoder.encode("TestPass@2026"),
                "+88017****9999",
                role,
                true,
                false
        ));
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
    void demoAccountsAreProtectedFromAdminMutation() throws Exception {
        MockHttpSession adminSession = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        UUID demoScribeId = userRepository.findByEmailIgnoreCase("scribe2@shrutisathi.demo").orElseThrow().getId();

        mockMvc.perform(patch("/api/v1/admin/users/" + demoScribeId + "/block")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":true}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanBlockUnblockNonDemoUserAndImmediateSessionRevocationWorks() throws Exception {
        MockHttpSession adminSession = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        User temp = createTempUser("block", UserRole.EXAMINEE);
        MockHttpSession tempSession = loginAs(temp.getEmail(), "TestPass@2026");

        mockMvc.perform(patch("/api/v1/admin/users/" + temp.getId() + "/block")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":true}"))
                .andExpect(status().isOk());

        // Existing session immediately rejected
        mockMvc.perform(get("/api/v1/auth/me").session(tempSession))
                .andExpect(status().isForbidden());

        // New login rejected
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + temp.getEmail() + "\",\"password\":\"TestPass@2026\"}"))
                .andExpect(status().isForbidden());

        // Unblock restores login
        mockMvc.perform(patch("/api/v1/admin/users/" + temp.getId() + "/block")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":false}"))
                .andExpect(status().isOk());

        loginAs(temp.getEmail(), "TestPass@2026");
    }

    @Test
    void roleDemotionImmediatelyRevokesExistingAuthoritySession() throws Exception {
        MockHttpSession adminSession = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        User temp = createTempUser("auth", UserRole.AUTHORITY);
        MockHttpSession tempSession = loginAs(temp.getEmail(), "TestPass@2026");

        mockMvc.perform(get("/api/v1/authority/dashboard").session(tempSession))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/admin/users/" + temp.getId())
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"EXAMINEE\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/authority/dashboard").session(tempSession))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminValidationAndGlobalExceptionMappingReturnProper4xx() throws Exception {
        MockHttpSession adminSession = loginAs("admin@shrutisathi.demo", "DemoPass@2026");
        User temp = createTempUser("val", UserRole.EXAMINEE);

        mockMvc.perform(patch("/api/v1/admin/users/" + temp.getId())
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"x\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{bad-json"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/admin/users/not-a-uuid")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Valid\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/v1/auth/login").session(adminSession))
                .andExpect(status().isMethodNotAllowed());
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

    @Test
    void auditHashChainRemainsIntactAfterPersistence() {
        var result = auditService.verifyLedger();
        assertThat(result.get("intact")).isEqualTo(true);
    }
}
