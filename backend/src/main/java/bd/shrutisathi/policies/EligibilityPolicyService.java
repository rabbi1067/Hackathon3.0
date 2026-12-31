package bd.shrutisathi.policies;

import bd.shrutisathi.common.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
public class EligibilityPolicyService {

    private static final ZoneId DHAKA_ZONE = ZoneId.of("Asia/Dhaka");

    private final PolicyVersionRepository policyVersionRepository;
    private final EligibilityRuleRepository eligibilityRuleRepository;
    private final List<ScribeEligibilityRule> eligibilityRules;
    private final ExtraTimeCalculator extraTimeCalculator;

    public EligibilityPolicyService(PolicyVersionRepository policyVersionRepository,
                                    EligibilityRuleRepository eligibilityRuleRepository,
                                    List<ScribeEligibilityRule> eligibilityRules,
                                    ExtraTimeCalculator extraTimeCalculator) {
        this.policyVersionRepository = policyVersionRepository;
        this.eligibilityRuleRepository = eligibilityRuleRepository;
        this.eligibilityRules = eligibilityRules;
        this.extraTimeCalculator = extraTimeCalculator;
    }

    /**
     * Resolves the effective verification/freshness status of a rule under its policy version.
     * Only VERIFIED_POLICY (non-demo, within effective date window) may yield an authoritative decision.
     */
    public static String resolveRuleStatus(PolicyVersion version, EligibilityRule rule) {
        LocalDate today = LocalDate.now(DHAKA_ZONE);
        if (version == null) {
            return "UNVERIFIED_POLICY";
        }
        if ((version.getEffectiveFrom() != null && today.isBefore(version.getEffectiveFrom()))
                || (version.getEffectiveTo() != null && today.isAfter(version.getEffectiveTo()))) {
            return "EXPIRED_POLICY";
        }
        String raw = rule != null && rule.getRuleStatus() != null ? rule.getRuleStatus().trim().toUpperCase() : "UNVERIFIED_POLICY";
        if (version.isDemoPolicy() || "DEMO_POLICY".equals(raw)) {
            return "DEMO_POLICY";
        }
        if ("EXPIRED_POLICY".equals(raw)) {
            return "EXPIRED_POLICY";
        }
        if ("VERIFIED_POLICY".equals(raw)) {
            return "VERIFIED_POLICY";
        }
        return "UNVERIFIED_POLICY";
    }

    public PolicyVersion getActivePolicyVersion() {
        return policyVersionRepository.findFirstByActiveTrueOrderByEffectiveFromDesc()
                .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "NO_ACTIVE_POLICY",
                        "No active policy version is configured."));
    }

    public List<EligibilityRule> getActiveRules() {
        PolicyVersion active = getActivePolicyVersion();
        return eligibilityRuleRepository.findByPolicyVersionId(active.getId());
    }

    /**
     * Returns calculated extra minutes only when the exam level is mapped in the policy table.
     * Unknown/unmapped levels return 0 instead of inventing an official policy value.
     */
    public int calculateExtraTime(PolicyVersion version, String examLevel, int durationMinutes) {
        return eligibilityRuleRepository.findByPolicyVersionIdAndExamLevelIgnoreCase(version.getId(), examLevel)
                .map(r -> extraTimeCalculator.calculate(durationMinutes, r.getExtraTimePerHourMinutes(), r.getMinimumExtraTimeMinutes()))
                .orElse(0);
    }

    public PolicyEvaluationResult evaluateCandidate(PolicyVersion version, String examLevel,
                                                    int candidateGradeLevel, int examDurationMinutes) {
        return eligibilityRuleRepository.findByPolicyVersionIdAndExamLevelIgnoreCase(version.getId(), examLevel)
                .map(ruleCfg -> {
                    ScribeEligibilityRule strategy = eligibilityRules.stream()
                            .filter(s -> s.supports(examLevel))
                            .findFirst()
                            .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR,
                                    "RULE_STRATEGY_MISSING", "No evaluation strategy found for " + examLevel));
                    return strategy.evaluate(ruleCfg, candidateGradeLevel, examDurationMinutes);
                })
                .orElseGet(() -> unmappedResult(version, examLevel));
    }

    /**
     * Request-level outcome before any scribe candidate exists.
     * Only a VERIFIED_POLICY within its effective date window and mapped to a fixed maximum
     * scribe grade yields ELIGIBLE. Demo, unverified, expired, fixed-grade-less, and unmapped
     * levels all safely return NEEDS_AUTHORITY_REVIEW.
     */
    public PolicyEvaluationResult evaluateRequestLevel(PolicyVersion version, String examLevel,
                                                       int examDurationMinutes) {
        return eligibilityRuleRepository.findByPolicyVersionIdAndExamLevelIgnoreCase(version.getId(), examLevel)
                .map(ruleCfg -> {
                    String effectiveStatus = resolveRuleStatus(version, ruleCfg);
                    int extraMinutes = extraTimeCalculator.calculate(examDurationMinutes,
                            ruleCfg.getExtraTimePerHourMinutes(), ruleCfg.getMinimumExtraTimeMinutes());
                    boolean verified = "VERIFIED_POLICY".equals(effectiveStatus);
                    String extraTimeStatus = verified ? "VERIFIED_VALUE" : "PROVISIONAL_ESTIMATE";

                    if (!verified) {
                        return new PolicyEvaluationResult(
                                "NEEDS_AUTHORITY_REVIEW",
                                "POLICY_" + effectiveStatus,
                                version.getVersionLabel(),
                                effectiveStatus,
                                ruleCfg.getMaxScribeGrade(),
                                extraMinutes,
                                extraTimeStatus,
                                "কর্তৃপক্ষের যাচাই প্রয়োজন (" + effectiveStatus + "): এই নিয়মটি যাচাইকৃত সক্রিয় অফিসিয়াল পলিসি নয়; অতিরিক্ত সময় আনুমানিক। " + ruleCfg.getExplanationBn(),
                                "Needs Authority Review (" + effectiveStatus + "): This rule is not a verified current official policy; extra time is a provisional estimate. " + ruleCfg.getExplanationEn());
                    }
                    if (ruleCfg.getMaxScribeGrade() == null) {
                        return new PolicyEvaluationResult(
                                "NEEDS_AUTHORITY_REVIEW",
                                "AUTHORITY_LEVEL_CHECK_REQUIRED",
                                version.getVersionLabel(),
                                effectiveStatus,
                                null,
                                extraMinutes,
                                extraTimeStatus,
                                ruleCfg.getExplanationBn(),
                                ruleCfg.getExplanationEn());
                    }
                    return new PolicyEvaluationResult(
                            "ELIGIBLE",
                            "MAPPED_EXAM_LEVEL",
                            version.getVersionLabel(),
                            effectiveStatus,
                            ruleCfg.getMaxScribeGrade(),
                            extraMinutes,
                            extraTimeStatus,
                            ruleCfg.getExplanationBn() + " মনোনয়নের সময় প্রতিটি শ্রুতিলিপিকারের গ্রেড এই সীমার সঙ্গে যাচাই করা হবে।",
                            ruleCfg.getExplanationEn() + " Each nominated scribe's grade is checked against this cap at nomination.");
                })
                .orElseGet(() -> unmappedResult(version, examLevel));
    }

    private PolicyEvaluationResult unmappedResult(PolicyVersion version, String examLevel) {
        return new PolicyEvaluationResult(
                "NEEDS_AUTHORITY_REVIEW",
                "UNMAPPED_EXAM_LEVEL",
                version.getVersionLabel(),
                "UNMAPPED",
                null,
                0,
                "PENDING_AUTHORITY_REVIEW",
                "কর্তৃপক্ষের যাচাই প্রয়োজন: '" + examLevel + "' স্তরটি সক্রিয় পলিসি টেবিলে ম্যাপ করা নেই। অতিরিক্ত সময় অনুমান করা হয়নি।",
                "Needs Authority Review: Exam level '" + examLevel + "' is not mapped in the active policy table. No official extra time was invented.");
    }
}
