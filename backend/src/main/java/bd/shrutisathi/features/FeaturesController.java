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
    private final bd.shrutisathi.examinations.ExaminationRequestRepository requests;
    private final KeyPair qrKeyPair;

    public FeaturesController(ScribeProfileRepository scribes, AuditService audit,
            bd.shrutisathi.examinations.ExaminationRequestRepository requests,
            org.springframework.core.env.Environment environment) throws Exception {
        this.scribes = scribes;
        this.audit = audit;
        this.requests = requests;
        String secret = environment.getProperty("APP_QR_PRIVATE_KEY","");
        String publicKey = environment.getProperty("APP_QR_PUBLIC_KEY","");
        if (secret.isBlank() != publicKey.isBlank()) {
            throw new IllegalStateException("APP_QR_PRIVATE_KEY and APP_QR_PUBLIC_KEY must both be set or both be empty.");
        } else if (secret.isBlank()) {
            qrKeyPair = environment.matchesProfiles("prod") ? null : KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        } else {
            var factory = java.security.KeyFactory.getInstance("Ed25519");
            qrKeyPair = new KeyPair(
                    factory.generatePublic(new java.security.spec.X509EncodedKeySpec(Base64.getDecoder().decode(publicKey))),
                    factory.generatePrivate(new java.security.spec.PKCS8EncodedKeySpec(Base64.getDecoder().decode(secret))));
            var check = Signature.getInstance("Ed25519");
            check.initSign(qrKeyPair.getPrivate());
            byte[] proof = check.sign();
            check.initVerify(qrKeyPair.getPublic());
            if (!check.verify(proof)) throw new IllegalStateException("QR signing keys must match.");
        }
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

    /** Only the request identifier comes from the client. */
    public record QrPassRequest(@NotNull UUID requestId) {}

    @PostMapping("/qr-pass")
    @PreAuthorize("hasAnyRole('AUTHORITY','ADMIN','SUPER_ADMIN')")
    @org.springframework.transaction.annotation.Transactional
    public Map<String, Object> qrPass(@Valid @RequestBody QrPassRequest req) throws Exception {
        var exam = requests.lockRequest(req.requestId()).orElseThrow(() ->
                new bd.shrutisathi.common.exception.ApiException(org.springframework.http.HttpStatus.NOT_FOUND,
                        "REQUEST_NOT_FOUND","Request not found."));
        var expires = exam.getExamStartsAt().plusSeconds(60L * (exam.getDurationMinutes()+exam.getExtraTimeMinutes()));
        if (!"APPROVED".equals(exam.getStatus()) || !expires.isAfter(java.time.Instant.now())) {
            throw new bd.shrutisathi.common.exception.ApiException(org.springframework.http.HttpStatus.CONFLICT,
                    "PASS_UNAVAILABLE","An approved, unexpired exam is required.");
        }
        if (qrKeyPair == null) throw new bd.shrutisathi.common.exception.ApiException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"KEY_UNAVAILABLE","Signing is not configured.");
        String payload = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(Map.of(
                "requestId",exam.getId(),"status",exam.getStatus(),"extraMinutes",exam.getExtraTimeMinutes(),
                "policy",exam.getPolicyVersion().getVersionLabel(),"exp",expires.getEpochSecond()));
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
    @PreAuthorize("hasAnyRole('AUTHORITY','ADMIN','SUPER_ADMIN')")
    public Map<String, Object> analytics(@RequestParam(defaultValue = "8") int maxGrade) {
        maxGrade = Math.max(1, Math.min(maxGrade, 8));
        Map<String, Long> byArea = eligiblePool(maxGrade).stream()
                .collect(Collectors.groupingBy(ScribeProfile::getServiceArea, Collectors.counting()));
        return Map.of("eligibleByArea", byArea, "dataLabel", "synthetic demo dataset",
                "note", "District-level reality arrives with board adoption.");
    }

    @GetMapping("/policy-diff")
    @PreAuthorize("hasAnyRole('AUTHORITY','ADMIN','SUPER_ADMIN')")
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
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public Map<String, Object> verifyAudit() {
        return audit.verifyLedger();
    }
}
