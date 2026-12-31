package bd.shrutisathi.security;

import org.springframework.test.web.servlet.MockMvc;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Solves the math captcha the same way a browser user would. */
final class CaptchaTestSupport {
    private CaptchaTestSupport() {}

    record Solved(String token, String answer) {}

    static Solved solve(MockMvc mockMvc) throws Exception {
        String body = mockMvc.perform(get("/api/v1/auth/captcha"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Matcher question = Pattern.compile("(\\d+) \\+ (\\d+)").matcher(body);
        Matcher token = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"").matcher(body);
        if (!question.find() || !token.find()) {
            throw new IllegalStateException("captcha challenge unparseable: " + body);
        }
        int answer = Integer.parseInt(question.group(1)) + Integer.parseInt(question.group(2));
        return new Solved(token.group(1), Integer.toString(answer));
    }

    static String loginJson(MockMvc mockMvc, String email, String password) throws Exception {
        Solved captcha = solve(mockMvc);
        return "{\"email\":\"" + email + "\",\"password\":\"" + password
                + "\",\"captchaToken\":\"" + captcha.token()
                + "\",\"captchaAnswer\":\"" + captcha.answer() + "\"}";
    }
}
