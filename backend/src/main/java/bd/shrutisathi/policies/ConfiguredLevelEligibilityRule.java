package bd.shrutisathi.policies;

import org.springframework.stereotype.Component;

/**
 * General configurable rule for non-SSC mapped levels (HSC, JSC, UNIVERSITY_UNDERGRAD, etc.).
 * Relies strictly on database policy configuration; never assumes a universal formula.
 */
@Component
public class ConfiguredLevelEligibilityRule implements ScribeEligibilityRule {

    private final ExtraTimeCalculator extraTimeCalculator;

    public ConfiguredLevelEligibilityRule(ExtraTimeCalculator extraTimeCalculator) {
        this.extraTimeCalculator = extraTimeCalculator;
    }

    @Override
    public boolean supports(String examLevel) {
        return examLevel != null && !"SSC".equalsIgnoreCase(examLevel);
    }

    @Override
    public PolicyEvaluationResult evaluate(EligibilityRule cfg, int candidateGradeLevel, int examDurationMinutes) {
        String effectiveStatus = EligibilityPolicyService.resolveRuleStatus(cfg.getPolicyVersion(), cfg);
        int extraMinutes = extraTimeCalculator.calculate(
                examDurationMinutes, cfg.getExtraTimePerHourMinutes(), cfg.getMinimumExtraTimeMinutes());

        if (!"VERIFIED_POLICY".equals(effectiveStatus)) {
            return new PolicyEvaluationResult(
                    "NEEDS_AUTHORITY_REVIEW",
                    "POLICY_" + effectiveStatus,
                    cfg.getPolicyVersion().getVersionLabel(),
                    effectiveStatus,
                    cfg.getMaxScribeGrade(),
                    extraMinutes,
                    "PROVISIONAL_ESTIMATE",
                    "কর্তৃপক্ষের যাচাই প্রয়োজন (" + effectiveStatus + "): এই নিয়মটি যাচাইকৃত সক্রিয় অফিসিয়াল পলিসি নয়; চূড়ান্ত অনুমোদন/বাতিল দেওয়া হয়নি।",
                    "Needs Authority Review (" + effectiveStatus + "): This rule is not a verified current official policy, so no authoritative approval/rejection was made."
            );
        }

        if (cfg.getMaxScribeGrade() == null) {
            return new PolicyEvaluationResult(
                    "NEEDS_AUTHORITY_REVIEW",
                    "AUTHORITY_LEVEL_CHECK_REQUIRED",
                    cfg.getPolicyVersion().getVersionLabel(),
                    effectiveStatus,
                    null,
                    extraMinutes,
                    "VERIFIED_VALUE",
                    "কর্তৃপক্ষের যাচাই প্রয়োজন: এই পরীক্ষার স্তরের জন্য নির্দিষ্ট সর্বোচ্চ গ্রেড কনফিগার করা হয়নি।",
                    "Needs Authority Review: No fixed maximum scribe grade is configured for this exam level."
            );
        }

        int maxGrade = cfg.getMaxScribeGrade();
        if (candidateGradeLevel <= maxGrade) {
            return new PolicyEvaluationResult(
                    "ELIGIBLE",
                    "CONFIGURED_GRADE_ELIGIBLE",
                    cfg.getPolicyVersion().getVersionLabel(),
                    effectiveStatus,
                    maxGrade,
                    extraMinutes,
                    "VERIFIED_VALUE",
                    "বৈধ (" + effectiveStatus + "): সর্বোচ্চ অনুমোদিত গ্রেড ক্লাস " + maxGrade + "।",
                    "Eligible (" + effectiveStatus + "): Candidate meets configured max Class " + maxGrade + "."
            );
        }

        return new PolicyEvaluationResult(
                "REJECTED",
                "CONFIGURED_GRADE_EXCEEDS_MAX",
                cfg.getPolicyVersion().getVersionLabel(),
                effectiveStatus,
                maxGrade,
                extraMinutes,
                "VERIFIED_VALUE",
                "বাতিল: সক্রিয় পলিসি অনুযায়ী সর্বোচ্চ অনুমোদিত গ্রেড ক্লাস " + maxGrade + " (প্রার্থীর গ্রেড: ক্লাস " + candidateGradeLevel + ")।",
                "Rejected: Configured max scribe qualification is Class " + maxGrade + " (candidate is Class " + candidateGradeLevel + ")."
        );
    }
}
