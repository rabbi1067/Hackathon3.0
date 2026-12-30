package bd.shrutisathi.policies;

import bd.shrutisathi.common.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EligibilityPolicyService {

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

    public PolicyVersion getActivePolicyVersion() {
        return policyVersionRepository.findFirstByActiveTrueOrderByEffectiveFromDesc()
                .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "NO_ACTIVE_POLICY",
                        "No active policy version is configured."));
    }

    public List<EligibilityRule> getActiveRules() {
        PolicyVersion active = getActivePolicyVersion();
        return eligibilityRuleRepository.findByPolicyVersionId(active.getId());
    }

    public int calculateExtraTime(PolicyVersion version, String examLevel, int durationMinutes) {
        return eligibilityRuleRepository.findByPolicyVersionIdAndExamLevelIgnoreCase(version.getId(), examLevel)
                .map(r -> extraTimeCalculator.calculate(durationMinutes, r.getExtraTimePerHourMinutes(), r.getMinimumExtraTimeMinutes()))
                .orElseGet(() -> extraTimeCalculator.calculate(durationMinutes, 15, 10));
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
                .orElseGet(() -> unmappedResult(version, examLevel, examDurationMinutes));
    }

    /**
     * Request-level outcome before any scribe candidate exists. This is the single
     * source of truth ExaminationController must use: a level is ELIGIBLE only when
     * the active policy table maps it to a fixed maximum scribe grade (the candidate
     * grade itself is still checked per-scribe in {@link #evaluateCandidate}).
     * Mapped levels without a fixed grade (e.g. UNIVERSITY) and unmapped/unknown
     * levels both need authority review; nothing defaults to ELIGIBLE.
     */
    public PolicyEvaluationResult evaluateRequestLevel(PolicyVersion version, String examLevel,
                                                       int examDurationMinutes) {
        return eligibilityRuleRepository.findByPolicyVersionIdAndExamLevelIgnoreCase(version.getId(), examLevel)
                .map(ruleCfg -> {
                    int extraMinutes = extraTimeCalculator.calculate(examDurationMinutes,
                            ruleCfg.getExtraTimePerHourMinutes(), ruleCfg.getMinimumExtraTimeMinutes());
                    if (ruleCfg.getMaxScribeGrade() == null) {
                        return new PolicyEvaluationResult(
                                "NEEDS_AUTHORITY_REVIEW",
                                "AUTHORITY_LEVEL_CHECK_REQUIRED",
                                version.getVersionLabel(),
                                ruleCfg.getRuleStatus(),
                                null,
                                extraMinutes,
                                ruleCfg.getExplanationBn(),
                                ruleCfg.getExplanationEn());
                    }
                    return new PolicyEvaluationResult(
                            "ELIGIBLE",
                            "MAPPED_EXAM_LEVEL",
                            version.getVersionLabel(),
                            ruleCfg.getRuleStatus(),
                            ruleCfg.getMaxScribeGrade(),
                            extraMinutes,
                            ruleCfg.getExplanationBn() + " মনোনয়নের সময় প্রতিটি শ্রুতিলিপিকারের গ্রেড এই সীমার সঙ্গে যাচাই করা হবে।",
                            ruleCfg.getExplanationEn() + " Each nominated scribe's grade is checked against this cap at nomination.");
                })
                .orElseGet(() -> unmappedResult(version, examLevel, examDurationMinutes));
    }

    private PolicyEvaluationResult unmappedResult(PolicyVersion version, String examLevel, int examDurationMinutes) {
        return new PolicyEvaluationResult(
                "NEEDS_AUTHORITY_REVIEW",
                "UNMAPPED_EXAM_LEVEL",
                version.getVersionLabel(),
                "UNMAPPED",
                null,
                extraTimeCalculator.calculate(examDurationMinutes, 15, 10),
                "কর্তৃপক্ষের যাচাই প্রয়োজন: '" + examLevel + "' স্তরটি সক্রিয় পলিসি টেবিলে ম্যাপ করা নেই। AI অনুমান করবে না।",
                "Needs Authority Review: Exam level '" + examLevel + "' is not mapped in the active policy table. No guess was made.");
    }
}
