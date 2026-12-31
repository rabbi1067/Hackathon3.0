package bd.shrutisathi.stories;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SuccessStorySecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private MockHttpSession loginAs(String email) throws Exception {
        var res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "DemoPass@2026"))))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) res.getRequest().getSession(false);
    }

    @Test
    void publicEndpointReturnsSeededStoriesAndNonAdminsAreDeniedCrud() throws Exception {
        String raw = mockMvc.perform(get("/api/v1/public/stories"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode list = objectMapper.readTree(raw);
        assertThat(list.isArray()).isTrue();
        assertThat(list.size()).isGreaterThanOrEqualTo(4);

        for (String email : new String[]{"examinee@shrutisathi.demo", "scribe@shrutisathi.demo", "authority@shrutisathi.demo"}) {
            MockHttpSession session = loginAs(email);
            mockMvc.perform(get("/api/v1/admin/stories").session(session))
                    .andExpect(status().isForbidden());
            mockMvc.perform(post("/api/v1/admin/stories").session(session)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "initials", "XX",
                                    "badge", "Test",
                                    "quote", "Unauthorized attempt should be blocked.",
                                    "authorMeta", "Test user"))))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void adminCanCreateUnpublishUpdateAndDeleteStory() throws Exception {
        MockHttpSession admin = loginAs("admin@shrutisathi.demo");

        // Invalid short quote returns 400
        mockMvc.perform(post("/api/v1/admin/stories").session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "initials", "TS",
                                "badge", "Bad",
                                "quote", "short",
                                "authorMeta", "Test"))))
                .andExpect(status().isBadRequest());

        String createdRaw = mockMvc.perform(post("/api/v1/admin/stories").session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "initials", "TS",
                                "badge", "Test Story",
                                "quote", "Synthetic verification story added through the admin panel.",
                                "authorMeta", "QA Verification • Dhaka",
                                "accent", "MINT",
                                "published", true))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = objectMapper.readTree(createdRaw).required("id").asText();

        String publicAfterCreate = mockMvc.perform(get("/api/v1/public/stories"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(publicAfterCreate).contains(id);

        // Unpublish removes it from public endpoint
        mockMvc.perform(patch("/api/v1/admin/stories/" + id).session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("published", false, "badge", "Draft Story"))))
                .andExpect(status().isOk());

        String publicAfterHide = mockMvc.perform(get("/api/v1/public/stories"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(publicAfterHide).doesNotContain(id);

        mockMvc.perform(delete("/api/v1/admin/stories/" + id).session(admin))
                .andExpect(status().isOk());
    }
}
