package bd.shrutisathi.directory;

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
class DirectorySecurityTest {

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
    void publicReadWorksAndNonAdminsReceive403OnCrud() throws Exception {
        String centres = mockMvc.perform(get("/api/v1/public/centres"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String notices = mockMvc.perform(get("/api/v1/public/notices"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(objectMapper.readTree(centres).size()).isGreaterThanOrEqualTo(3);
        assertThat(objectMapper.readTree(notices).size()).isGreaterThanOrEqualTo(3);

        for (String email : new String[]{"examinee@shrutisathi.demo", "scribe@shrutisathi.demo", "authority@shrutisathi.demo"}) {
            MockHttpSession session = loginAs(email);
            mockMvc.perform(post("/api/v1/admin/centres").session(session)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("name", "Rogue Centre", "area", "Dhaka", "seats", 10))))
                    .andExpect(status().isForbidden());
            mockMvc.perform(post("/api/v1/admin/notices").session(session)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("title", "Rogue Notice", "body", "Should fail cleanly"))))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void adminFullCrudWorksForCentresAndNotices() throws Exception {
        MockHttpSession admin = loginAs("admin@shrutisathi.demo");

        // Centre CRUD
        String centreRaw = mockMvc.perform(post("/api/v1/admin/centres").session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Banani Model Centre", "area", "Banani, Dhaka",
                                "seats", 40, "ramp", true, "lift", true, "quietRoom", true, "largePrint", false))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String cid = objectMapper.readTree(centreRaw).required("id").asText();

        mockMvc.perform(patch("/api/v1/admin/centres/" + cid).session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("largePrint", true, "seats", 55))))
                .andExpect(status().isOk());

        assertThat(mockMvc.perform(get("/api/v1/public/centres")).andReturn().getResponse().getContentAsString())
                .contains("Banani Model Centre").contains("55");

        mockMvc.perform(delete("/api/v1/admin/centres/" + cid).session(admin)).andExpect(status().isOk());

        // Notice CRUD + unpublish hides from public
        String noticeRaw = mockMvc.perform(post("/api/v1/admin/notices").session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "QA Orientation Notice", "body", "All scribes report 30 minutes before exam start.",
                                "examLevel", "SSC", "published", true))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String nid = objectMapper.readTree(noticeRaw).required("id").asText();

        assertThat(mockMvc.perform(get("/api/v1/public/notices")).andReturn().getResponse().getContentAsString())
                .contains(nid);

        mockMvc.perform(patch("/api/v1/admin/notices/" + nid).session(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("published", false))))
                .andExpect(status().isOk());

        assertThat(mockMvc.perform(get("/api/v1/public/notices")).andReturn().getResponse().getContentAsString())
                .doesNotContain(nid);

        mockMvc.perform(delete("/api/v1/admin/notices/" + nid).session(admin)).andExpect(status().isOk());
    }
}
