package bd.shrutisathi.policies;

import org.springframework.stereotype.Component;

/**
 * Official annex-mapped SSC rule implementation.
 * Uses the configured maximum scribe grade (Class 8 for SSC) rather than examinee_grade - 1.
 */
@Component
public class SscPolicy2025Rule implements ScribeEligibilityRule {

    private final ExtraTimeCalculator extraTimeCalculator;

    public SscPolicy2025Rule(ExtraTimeCalculator extraTimeCalculator) {
        this.extraTimeCalculator = extraTimeCalculator;
    }

    @Override
    public boolean supports(String examLevel) {
        return "SSC".equalsIgnoreCase(examLevel);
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
                    "কর্তৃপক্ষের যাচাই প্রয়োজন (" + effectiveStatus + "): SSC পলিসি যাচাইকৃত/মেয়াদযুক্ত না হওয়ায় চূড়ান্ত সিদ্ধান্ত দেওয়া হয়নি।",
                    "Needs Authority Review (" + effectiveStatus + "): SSC policy is not verified/current, so no final decision was made."
            );
        }

        int maxGrade = cfg.getMaxScribeGrade() != null ? cfg.getMaxScribeGrade() : 8;
        if (candidateGradeLevel <= maxGrade) {
            return new PolicyEvaluationResult(
                    "ELIGIBLE",
                    "SSC_GRADE_ELIGIBLE",
                    cfg.getPolicyVersion().getVersionLabel(),
                    effectiveStatus,
                    maxGrade,
                    extraMinutes,
                    "VERIFIED_VALUE",
                    "বৈধ: SSC পরীক্ষায় সর্বোচ্চ অনুমোদিত শ্রুতিলিপিকার গ্রেড ক্লাস " + maxGrade + " (প্রার্থীর গ্রেড: ক্লাস " + candidateGradeLevel + ")।",
                    "Eligible: SSC policy allows scribes up to Class " + maxGrade + " (candidate is Class " + candidateGradeLevel + ")."
            );
        }

        return new PolicyEvaluationResult(
                "REJECTED",
                "SSC_GRADE_EXCEEDS_MAX",
                cfg.getPolicyVersion().getVersionLabel(),
                effectiveStatus,
                maxGrade,
                extraMinutes,
                "VERIFIED_VALUE",
                "বাতিল: SSC পরীক্ষায় সর্বোচ্চ অনুমোদিত শ্রুতিলিপিকার গ্রেড ক্লাস " + maxGrade + ", কিন্তু প্রার্থীর গ্রেড ক্লাস " + candidateGradeLevel + "।",
                "Rejected: Active SSC policy caps scribe qualification at Class " + maxGrade + "; candidate is Class " + candidateGradeLevel + "."
        );
    }
}
