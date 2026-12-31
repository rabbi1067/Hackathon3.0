package bd.shrutisathi.assistant;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Public, rate-limited ShrutiSathi Help Assistant.
 * - Uses Gemini REST API server-side when AI_PROVIDER_ENABLED=true and GEMINI_API_KEY is set.
 * - Falls back cleanly and honestly to deterministic Policy FAQ responses otherwise.
 * - Never exposes API keys to clients and never decides eligibility or approvals.
 */
@RestController
@RequestMapping("/api/v1/public/assistant")
public class HelpAssistantController {

    private static final Logger log = LoggerFactory.getLogger(HelpAssistantController.class);

    private static final String SYSTEM_INSTRUCTION =
            "You are the ShrutiSathi Help Assistant for an accessible examination & scribe coordination platform in Bangladesh (UN SDG 10, Target 10.2). "
            + "Answer concisely (2-4 short sentences) in the same language as the user (Bangla or English). "
            + "Verified policy facts (2025.1-BD): SSC max scribe class is Class 8; extra time is 15 minutes per hour (proportional < 1 hour, minimum 10 minutes; e.g., 180 min -> 45 min, 30 min -> 10 min); "
            + "up to 2 distinct scribes (Primary + Backup); 7-day readiness tracker is an internal target; unmapped levels (e.g., University) require authority review. "
            + "IMPORTANT: Never approve/reject requests, never promise guaranteed matches, never ask for NID/phone/medical documents, "
            + "and clearly remind users that final decisions always come from the deterministic policy engine and human exam authority.";

    private final boolean aiEnabled;
    private final String apiKey;
    private final String model;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public HelpAssistantController(
            @Value("${app.ai.enabled:false}") boolean aiEnabled,
            @Value("${app.ai.gemini-api-key:}") String apiKey,
            @Value("${app.ai.gemini-model:gemini-2.5-flash}") String model,
            ObjectMapper objectMapper) {
        this.aiEnabled = aiEnabled;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-2.5-flash" : model.trim();
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();
    }

    public record AskRequest(
            @NotBlank @Size(min = 2, max = 500) String message,
            @Size(max = 8) String lang
    ) {}

    private boolean isGeminiConfigured() {
        return aiEnabled && !apiKey.isBlank();
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("configured", isGeminiConfigured());
        out.put("provider", isGeminiConfigured() ? "GEMINI" : "LOCAL_FAQ");
        out.put("model", model);
        return out;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> ask(@Valid @RequestBody AskRequest dto) {
        String question = dto.message().trim();
        boolean bn = "bn".equalsIgnoreCase(dto.lang()) || containsBengali(question);

        if (isGeminiConfigured()) {
            try {
                String answer = callGemini(question, bn);
                if (answer != null && !answer.isBlank()) {
                    return Map.of(
                            "reply", answer.trim(),
                            "mode", "GEMINI",
                            "model", model,
                            "disclaimer", bn
                                    ? "সহায়ক উত্তর — চূড়ান্ত যোগ্যতা ও অনুমোদন নীতিমালা ইঞ্জিন এবং কর্তৃপক্ষ নির্ধারণ করে।"
                                    : "Assistant guidance only — final eligibility and approval come from the policy engine and human authority."
                    );
                }
            } catch (Exception ex) {
                log.warn("Gemini assistant request failed ({}); falling back to LOCAL_FAQ", ex.getClass().getSimpleName());
            }
        }

        return Map.of(
                "reply", localPolicyFaq(question, bn),
                "mode", "LOCAL_FAQ",
                "model", "deterministic-faq",
                "disclaimer", bn
                        ? "পলিসি FAQ উত্তর (GEMINI_API_KEY সেট করলে লাইভ AI সচল হবে)।"
                        : "Policy FAQ answer (set AI_PROVIDER_ENABLED=true and GEMINI_API_KEY on the backend to enable live Gemini)."
        );
    }

    private String callGemini(String question, boolean bn) throws Exception {
        String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";
        Map<String, Object> body = Map.of(
                "system_instruction", Map.of("parts", List.of(Map.of("text", SYSTEM_INSTRUCTION))),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", (bn ? "[Reply in Bangla] " : "[Reply in English] ") + question))
                )),
                "generationConfig", Map.of("maxOutputTokens", 280, "temperature", 0.3)
        );
        HttpRequest req = HttpRequest.newBuilder(URI.create(endpoint))
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();
        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            log.warn("Gemini API returned HTTP {}", resp.statusCode());
            return null;
        }
        JsonNode root = objectMapper.readTree(resp.body());
        JsonNode text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        return text.isTextual() ? text.asText() : null;
    }

    private String localPolicyFaq(String q, boolean bn) {
        String low = q.toLowerCase(Locale.ROOT);
        if (low.contains("extra") || low.contains("time") || low.contains("সময়") || low.contains("মিনিট") || low.contains("180")) {
            return bn
                    ? "নীতিমালা ২০২৫ অনুযায়ী অতিরিক্ত সময় প্রতি ঘণ্টায় ১৫ মিনিট (সর্বনিম্ন ১০ মিনিট)। যেমন: ১৮০ মিনিটের পরীক্ষায় +৪৫ মিনিট এবং ৩০ মিনিটের পরীক্ষায় +১০ মিনিট। চূড়ান্ত হিসাব /#policy-simulator-এ যাচাই করতে পারেন।"
                    : "Under policy 2025.1-BD, extra time is 15 min/hour (proportional under 1 hour, minimum 10 min). Example: 180 min -> +45 min, 30 min -> +10 min. Verify live in the Policy Simulator.";
        }
        if (low.contains("ssc") || low.contains("class") || low.contains("eligible") || low.contains("যোগ্য") || low.contains("শ্রেণি") || low.contains("ক্লাস")) {
            return bn
                    ? "SSC পরীক্ষার জন্য সর্বোচ্চ অনুমোদিত শ্রুতিলিপিকার যোগ্যতা ক্লাস ৮ (Annex-1)। ক্লাস ৯ বা তার বেশি যোগ্যতা SSC-তে অযোগ্য। বিশ্ববিদ্যালয় পর্যায়ে কর্তৃপক্ষের রিভিউ প্রয়োজন।"
                    : "For SSC, the maximum allowed scribe qualification is Class 8 (Annex-1). Class 9 and above are rejected for SSC. Unmapped levels such as University require authority review.";
        }
        if (low.contains("backup") || low.contains("withdraw") || low.contains("ব্যাকআপ") || low.contains("প্রত্যাহার") || low.contains("sos")) {
            return bn
                    ? "একটি আবেদনে সর্বোচ্চ ২ জন আলাদা শ্রুতিলিপিকার (Primary ও Backup) রাখা যায়। Primary সরে গেলে Backup অটোমেটিক প্রমোট হওয়ার চেষ্টা করে; আর প্রাইভেসি-সেফ SOS লিংক থেকে নতুন আগ্রহ সংগ্রহ করা যায় (কোনো ব্যক্তিগত তথ্য ছাড়াই)।"
                    : "Up to 2 distinct scribes (Primary + Backup) can be nominated. If Primary withdraws, Backup is atomically promoted; zero-PII SOS links collect backup volunteer interest without exposing identity.";
        }
        if (low.contains("demo") || low.contains("login") || low.contains("password") || low.contains("লগইন") || low.contains("ডেমো")) {
            return bn
                    ? "সব ডেমো অ্যাকাউন্টের পাসওয়ার্ড DemoPass@2026। /login পেজে Examinee, Scribe, Authority ও Admin-এর ওয়ান-ক্লিক লগইন আছে। বিস্তারিত /docs পেজে পাবেন।"
                    : "All synthetic demo accounts share password DemoPass@2026 with one-click login cards on /login (Examinee, Scribe, Authority, Admin). Full details are on /docs.";
        }
        if (low.contains("consent") || low.contains("guardian") || low.contains("sms") || low.contains("অভিভাবক") || low.contains("সম্মতি")) {
            return bn
                    ? "অপ্রাপ্তবয়স্ক শ্রুতিলিপিকারের জন্য অভিভাবকের সম্মতি একটি সেফগার্ডিং ধাপ। ডেমোতে শুধু Admin সিমুলেটেড SMS লিংক তৈরি করতে পারেন; কোনো আসল SMS পাঠানো হয় না।"
                    : "Guardian consent is a safeguarding step for under-18 scribes. In this demo, only Admin can generate the labelled simulated SMS link; no real SMS is sent.";
        }
        return bn
                ? "শ্রুতিসাথীতে স্বাগতম! আপনি SSC যোগ্যতা, অতিরিক্ত সময় (15 min/hr), ব্যাকআপ প্রমোশন, অভিভাবক সম্মতি বা ডেমো লগইন নিয়ে প্রশ্ন করতে পারেন। বিস্তারিত /docs পেজে দেখুন।"
                : "Welcome to ShrutiSathi! Ask about SSC eligibility (max Class 8), extra time (15 min/hr), backup promotion, guardian consent, or demo login. See /docs for full details.";
    }

    private static boolean containsBengali(String s) {
        return s.codePoints().anyMatch(cp -> cp >= 0x0980 && cp <= 0x09FF);
    }
}
