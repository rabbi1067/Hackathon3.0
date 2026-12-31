package bd.shrutisathi.assistant;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class HelpAssistantControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void statusAndLocalFaqFallbackWorkWithoutApiKey() throws Exception {
        String statusJson = mockMvc.perform(get("/api/v1/public/assistant/status"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(statusJson).contains("\"configured\":false").contains("\"provider\":\"LOCAL_FAQ\"");

        String extraTime = mockMvc.perform(post("/api/v1/public/assistant")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("message", "How much extra time for 180 min exam?", "lang", "en"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(extraTime).contains("LOCAL_FAQ").contains("45");

        String sscRule = mockMvc.perform(post("/api/v1/public/assistant")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("message", "SSC scribe class eligibility", "lang", "en"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(sscRule).contains("Class 8");
    }

    @Test
    void invalidOrOversizedPromptsAreRejected() throws Exception {
        mockMvc.perform(post("/api/v1/public/assistant")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("message", "x"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/public/assistant")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("message", "a".repeat(520)))))
                .andExpect(status().isBadRequest());
    }
}
