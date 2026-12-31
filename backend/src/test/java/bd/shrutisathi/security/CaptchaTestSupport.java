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

    private static final java.util.concurrent.atomic.AtomicInteger IP_SEQ =
            new java.util.concurrent.atomic.AtomicInteger(1);

    static Solved solve(MockMvc mockMvc) throws Exception {
        String ip = "10.99." + (IP_SEQ.getAndIncrement() % 250) + ".7";
        String body = mockMvc.perform(get("/api/v1/auth/captcha")
                        .with(req -> { req.setRemoteAddr(ip); return req; }))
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
