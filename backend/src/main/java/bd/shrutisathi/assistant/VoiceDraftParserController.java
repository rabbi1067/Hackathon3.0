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
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Bilingual (Bangla / English / Banglish) Voice Draft parser.
 * - When AI_PROVIDER_ENABLED=true and GEMINI_API_KEY is set, uses Gemini server-side
 *   to extract structured exam request fields from mixed-language speech transcripts.
 * - Always falls back cleanly to a deterministic local parser (zero API key needed).
 * - Never approves requests, never decides eligibility, and never asks for NID/medical data.
 */
@RestController
@RequestMapping("/api/v1/public/voice-parse")
public class VoiceDraftParserController {

    private static final Logger log = LoggerFactory.getLogger(VoiceDraftParserController.class);

    private static final String SYSTEM_INSTRUCTION =
            "You extract structured exam-support request drafts from noisy Bangla, English, or Banglish speech transcripts. "
            + "Respond ONLY with valid JSON containing keys: "
            + "examLevel (SSC|HSC|JSC|UNIVERSITY|null), subject (string|null), durationMinutes (integer|null), "
            + "preferredLanguage (Bangla|English|null), accommodations (array of short English labels), "
            + "normalizedSummary (concise 1-sentence summary in user's language). "
            + "Convert Bangla digits to Western digits and hours to minutes. "
            + "Never invent facts not implied by the transcript and never decide eligibility.";

    private final boolean aiEnabled;
    private final String apiKey;
    private final String model;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public VoiceDraftParserController(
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

    public record ParseRequest(
            @NotBlank @Size(min = 2, max = 1200) String transcript,
            @Size(max = 12) String lang
    ) {}

    private boolean isGeminiConfigured() {
        return aiEnabled && !apiKey.isBlank();
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> parse(@Valid @RequestBody ParseRequest req) {
        String transcript = req.transcript().trim();
        String lang = req.lang() != null ? req.lang().trim() : "bn";
        if (isGeminiConfigured()) {
            try {
                Map<String, Object> aiParsed = callGemini(transcript);
                if (aiParsed != null) {
                    aiParsed.put("provider", "GEMINI");
                    aiParsed.put("model", model);
                    aiParsed.put("disclaimer", "Draft parsed by Gemini AI — please review before submitting.");
                    return aiParsed;
                }
            } catch (Exception ex) {
                log.warn("Gemini voice parse failed, falling back to local parser: {}", ex.getClass().getSimpleName());
            }
        }
        Map<String, Object> local = parseLocal(transcript, lang);
        local.put("provider", "LOCAL_PARSER");
        local.put("disclaimer", "Parsed locally with deterministic Bangla/English rules — please review before submitting.");
        return local;
    }

    private Map<String, Object> callGemini(String transcript) throws Exception {
        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;
        Map<String, Object> payload = Map.of(
                "system_instruction", Map.of("parts", List.of(Map.of("text", SYSTEM_INSTRUCTION))),
                "contents", List.of(Map.of("parts", List.of(Map.of("text", transcript)))),
                "generationConfig", Map.of(
                        "temperature", 0.1,
                        "maxOutputTokens", 300,
                        "responseMimeType", "application/json"
                )
        );
        HttpRequest httpReq = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();
        HttpResponse<String> resp = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            return null;
        }
        JsonNode root = objectMapper.readTree(resp.body());
        JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        if (textNode.isMissingNode() || textNode.asText().isBlank()) return null;

        JsonNode parsed = objectMapper.readTree(textNode.asText());
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("examLevel", textOrNull(parsed, "examLevel"));
        out.put("subject", textOrNull(parsed, "subject"));
        out.put("durationMinutes", parsed.hasNonNull("durationMinutes") ? parsed.get("durationMinutes").asInt() : null);
        out.put("preferredLanguage", textOrNull(parsed, "preferredLanguage"));
        List<String> acc = new ArrayList<>();
        if (parsed.path("accommodations").isArray()) {
            parsed.path("accommodations").forEach(n -> {
                if (!n.asText().isBlank()) acc.add(n.asText().trim());
            });
        }
        out.put("accommodations", acc);
        out.put("normalizedSummary", textOrNull(parsed, "normalizedSummary"));
        return out;
    }

    private static String textOrNull(JsonNode node, String key) {
        JsonNode v = node.path(key);
        if (v.isMissingNode() || v.isNull()) return null;
        String s = v.asText().trim();
        return s.isEmpty() || "null".equalsIgnoreCase(s) ? null : s;
    }

    /** Converts Bangla digits (০-৯) to Western ASCII digits (0-9). */
    public static String normalizeDigits(String input) {
        if (input == null) return "";
        StringBuilder sb = new StringBuilder(input.length());
        for (char ch : input.toCharArray()) {
            if (ch >= '০' && ch <= '৯') {
                sb.append((char) ('0' + (ch - '০')));
            } else {
                sb.append(ch);
            }
        }
        return sb.toString();
    }

    public static Map<String, Object> parseLocal(String rawTranscript, String langHint) {
        String normalized = normalizeDigits(rawTranscript).toLowerCase(Locale.ROOT);

        // 1. Exam level detection (English + Bangla + Banglish)
        String examLevel = null;
        if (containsAny(normalized, "ssc", "এসএসসি", "মাধ্যমিক", "ss c", "ssc exam")) examLevel = "SSC";
        else if (containsAny(normalized, "hsc", "এইচএসসি", "উচ্চ মাধ্যমিক", "college")) examLevel = "HSC";
        else if (containsAny(normalized, "jsc", "জেএসসি", "jdc", "জেডিসি")) examLevel = "JSC";
        else if (containsAny(normalized, "university", "ভার্সিটি", "বিশ্ববিদ্যালয়", "বিশ্ববিদ্যালয়", "honours", "honors", "অনার্স", "masters", "মাস্টার্স")) examLevel = "UNIVERSITY";

        // 2. Subject detection
        String subject = null;
        Map<String, String[]> subjectMap = new LinkedHashMap<>();
        subjectMap.put("General Mathematics", new String[]{"general math", "সাধারণ গণিত", "গণিত", "math", "mathematics", "ম্যাথ"});
        subjectMap.put("Physics", new String[]{"physics", "পদার্থ", "ফিজিক্স"});
        subjectMap.put("Chemistry", new String[]{"chemistry", "রসায়ন", "রসায়ন", "কেমিস্ট্রি"});
        subjectMap.put("Biology", new String[]{"biology", "জীববিজ্ঞান", "বায়োলজি"});
        subjectMap.put("English", new String[]{"english", "ইংরেজি", "ইংলিশ"});
        subjectMap.put("Bangla", new String[]{"bangla", "bengali", "বাংলা"});
        subjectMap.put("ICT", new String[]{"ict", "আইসিটি", "তথ্য ও যোগাযোগ", "computer"});
        subjectMap.put("Accounting", new String[]{"accounting", "হিসাববিজ্ঞান"});
        subjectMap.put("Economics", new String[]{"economics", "অর্থনীতি"});
        for (Map.Entry<String, String[]> e : subjectMap.entrySet()) {
            if (containsAny(normalized, e.getValue())) {
                subject = e.getKey();
                break;
            }
        }

        // 3. Duration detection (minutes and hours, Bangla or English)
        Integer durationMinutes = null;
        Matcher minM = Pattern.compile("(\\d{2,3})\\s*(?:min|mins|minute|minutes|মিনিট|মি\\.)").matcher(normalized);
        Matcher hrMinM = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*(?:hr|hrs|hour|hours|ঘণ্টা|ঘন্টা)").matcher(normalized);
        if (minM.find()) {
            int val = Integer.parseInt(minM.group(1));
            if (val >= 15 && val <= 600) durationMinutes = val;
        } else if (hrMinM.find()) {
            double hrs = Double.parseDouble(hrMinM.group(1));
            int val = (int) Math.round(hrs * 60.0);
            if (val >= 15 && val <= 600) durationMinutes = val;
        }

        // 4. Preferred language detection
        String preferredLanguage = null;
        if (containsAny(normalized, "english medium", "in english", "ইংরেজিতে", "ইংরেজি মাধ্যম")) preferredLanguage = "English";
        else if (containsAny(normalized, "বাংলায়", "বাংলায়", "in bangla", "bangla version", "বাংলা মাধ্যম")) preferredLanguage = "Bangla";
        else if (langHint != null && langHint.toLowerCase(Locale.ROOT).startsWith("en")) preferredLanguage = "English";
        else preferredLanguage = "Bangla";

        // 5. Accommodations detection
        List<String> accommodations = new ArrayList<>();
        if (containsAny(normalized, "large print", "বড় হরফ", "বড় হরফ", "বড় প্রশ্ন", "বড় প্রশ্ন", "large font")) accommodations.add("Large-print question paper");
        if (containsAny(normalized, "quiet room", "নিরিবিলি", "শান্ত রুম", "শান্ত কক্ষ", "separate room", "আলাদা রুম", "আলাদা কক্ষ")) accommodations.add("Quiet separate seating");
        if (containsAny(normalized, "ramp", "wheelchair", "র‍্যাম্প", "র্যাম্প", "হুইলচেয়ার", "হুইলচেয়ার", "ground floor", "নিচতলা")) accommodations.add("Wheelchair / ground-floor ramp access");
        if (containsAny(normalized, "extra time", "অতিরিক্ত সময়", "অতিরিক্ত সময়")) accommodations.add("Policy extra-time allowance");
        if (containsAny(normalized, "braille", "ব্রেইল")) accommodations.add("Braille support");
        if (containsAny(normalized, "audio", "screen reader", "অডিও")) accommodations.add("Audio / screen-reader support");

        List<String> parts = new ArrayList<>();
        if (examLevel != null) parts.add(examLevel);
        if (subject != null) parts.add(subject);
        if (durationMinutes != null) parts.add(durationMinutes + " min");
        if (!accommodations.isEmpty()) parts.add(String.join(", ", accommodations));
        String summary = parts.isEmpty() ? rawTranscript : String.join(" · ", parts);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("examLevel", examLevel);
        out.put("subject", subject);
        out.put("durationMinutes", durationMinutes);
        out.put("preferredLanguage", preferredLanguage);
        out.put("accommodations", accommodations);
        out.put("normalizedSummary", summary);
        return out;
    }

    private static boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) return true;
        }
        return false;
    }
}
