package bd.shrutisathi.features;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.scribes.ScribeProfile;
import bd.shrutisathi.scribes.ScribeProfileRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Additive feature endpoints. All counts come from the live (synthetic demo)
 * database and are labelled as such; eligibility decisions remain with the
 * policy engine and a human authority. AI never decides eligibility here.
 */
@RestController
@RequestMapping("/api/v1/features")
public class FeaturesController {

    private final ScribeProfileRepository scribes;
    private final AuditService audit;
    // Ephemeral demo keypair: private key never leaves the server.
    // Production must load a persistent key from a secret manager / env.
    private final KeyPair qrKeyPair;

    public FeaturesController(ScribeProfileRepository scribes, AuditService audit) throws Exception {
        this.scribes = scribes;
        this.audit = audit;
        this.qrKeyPair = KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
    }

    private List<ScribeProfile> eligiblePool(int maxGrade) {
        return scribes.findByActiveTrue().stream()
                .filter(s -> "VERIFIED".equalsIgnoreCase(s.getVerificationStatus()))
                .filter(s -> s.getGradeLevel() <= maxGrade)
                .toList();
    }

    /** Counterfactual advisor: never suggests relaxing the policy grade limit. */
    @GetMapping("/counterfactual")
    public Map<String, Object> counterfactual(@RequestParam String area,
                                              @RequestParam(defaultValue = "8") int maxGrade) {
        maxGrade = Math.max(1, Math.min(maxGrade, 8)); // policy ceiling; never relax
        var pool = eligiblePool(maxGrade);
        long sameArea = pool.stream().filter(s -> s.getServiceArea().equalsIgnoreCase(area)).count();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("sameAreaEligible", sameArea);
        out.put("allAreasEligible", pool.size());
        out.put("suggestionBn", sameArea > 0
                ? "আপনার এলাকায় " + sameArea + " জন যাচাইকৃত শ্রুতিলেখক আছেন।"
                : "আপনার এলাকায় কেউ নেই; পাশের এলাকা পর্যন্ত খোঁজ বাড়ালে " + pool.size() + " জন পাওয়া যাবে। নীতিমালার শ্রেণি-সীমা শিথিল করা হয় না।");
        out.put("suggestionEn", sameArea > 0
                ? sameArea + " verified scribe(s) in your area."
                : "None in your area; widening the search finds " + pool.size() + ". The policy grade limit is never relaxed.");
        out.put("dataLabel", "synthetic demo dataset");
        return out;
    }

    public record QrPassRequest(
            @NotNull @Pattern(regexp="APPROVED") String status,
            @Min(0) @Max(120) int extraMinutes,
            @NotNull @Pattern(regexp="[A-Za-z0-9.\\-]{1,32}") String policyVersion
    ) {}

    /** Zero-PII QR pass payload, Ed25519-signed (NOT HMAC: no secret in the browser). */
    @PostMapping("/qr-pass")
    @PreAuthorize("hasAnyRole('AUTHORITY','ADMIN')")
    public Map<String, Object> qrPass(@Valid @RequestBody QrPassRequest req) throws Exception {
        String payload = "{\"status\":\"" + req.status() + "\",\"extraMinutes\":" + req.extraMinutes()
                + ",\"policy\":\"" + req.policyVersion() + "\",\"exp\":\"exam-day\"}";
        Signature sig = Signature.getInstance("Ed25519");
        sig.initSign(qrKeyPair.getPrivate());
        sig.update(payload.getBytes(StandardCharsets.UTF_8));
        return Map.of(
                "payload", payload,
                "signatureBase64", Base64.getEncoder().encodeToString(sig.sign()),
                "publicKeyBase64", Base64.getEncoder().encodeToString(qrKeyPair.getPublic().getEncoded()),
                "algorithm", "Ed25519",
                "containsPii", false);
    }

    @GetMapping("/analytics/supply-demand")
    @PreAuthorize("hasAnyRole('AUTHORITY','ADMIN')")
    public Map<String, Object> analytics(@RequestParam(defaultValue = "8") int maxGrade) {
        maxGrade = Math.max(1, Math.min(maxGrade, 8));
        Map<String, Long> byArea = eligiblePool(maxGrade).stream()
                .collect(Collectors.groupingBy(ScribeProfile::getServiceArea, Collectors.counting()));
        return Map.of("eligibleByArea", byArea, "dataLabel", "synthetic demo dataset",
                "note", "District-level reality arrives with board adoption.");
    }

    @GetMapping("/policy-diff")
    @PreAuthorize("hasAnyRole('AUTHORITY','ADMIN')")
    public Map<String, Object> policyDiff(@RequestParam int fromMaxGrade, @RequestParam int toMaxGrade) {
        int clampedFrom = Math.max(1, Math.min(fromMaxGrade, 16));
        int clampedTo = Math.max(1, Math.min(toMaxGrade, 16));
        return Map.of(
                "fromMaxGrade", clampedFrom, "eligibleBefore", eligiblePool(clampedFrom).size(),
                "toMaxGrade", clampedTo, "eligibleAfter", eligiblePool(clampedTo).size(),
                "dataLabel", "synthetic demo scenario; not a board-issued policy");
    }

    public record ExplainRequest(@NotBlank String reasonCode) {}

    /** Plain-Bangla explainer: deterministic templates, decision unchanged. */
    @PostMapping("/explain")
    public Map<String, Object> explain(@Valid @RequestBody ExplainRequest req) {
        String bn = switch (req.reasonCode()) {
            case "GRADE_ABOVE_MAX" -> "এই শ্রুতিলেখকের শ্রেণি নীতিমালার সীমার বেশি, তাই তিনি এই পরীক্ষায় লিখতে পারবেন না। শ্রেণি ৮ বা তার নিচের কাউকে বেছে নিন।";
            case "SCHEDULE_CONFLICT" -> "এই শ্রুতিলেখক ওই সময়ে অন্য পরীক্ষায় ব্যস্ত। অন্য সময় বা অন্য শ্রুতিলেখক বেছে নিন।";
            case "VERIFICATION_PENDING" -> "এই শ্রুতিলেখকের যাচাই এখনো শেষ হয়নি। যাচাই শেষ হলে তিনি তালিকায় আসবেন।";
            default -> "কর্তৃপক্ষের সিদ্ধান্তের কারণ আবেদনের পাতায় দেওয়া আছে। প্রয়োজনে কর্তৃপক্ষের সাথে যোগাযোগ করুন।";
        };
        return Map.of("explanationBn", bn, "decisionChanged", false);
    }

    public record BundleRequest(List<String> items) {}

    @PostMapping("/accommodation-bundle/validate")
    public Map<String, Object> validateBundle(@RequestBody BundleRequest req) {
        Set<String> allowed = Set.of("scribe", "extra-time", "large-print", "braille",
                "reader", "quiet-room", "rest-break", "ground-floor");
        List<String> items = req.items() == null ? List.of() : req.items();
        List<String> unknown = items.stream().filter(i -> !allowed.contains(i)).toList();
        return Map.of("valid", unknown.isEmpty(), "unknownItems", unknown,
                "note", "Approval rests with the exam authority.");
    }

    @GetMapping("/audit/verify")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> verifyAudit() {
        return audit.verifyLedger();
    }
}
