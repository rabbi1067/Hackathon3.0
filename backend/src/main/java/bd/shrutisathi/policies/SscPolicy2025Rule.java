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
        int maxGrade = cfg.getMaxScribeGrade() != null ? cfg.getMaxScribeGrade() : 8;
        int extraMinutes = extraTimeCalculator.calculate(
                examDurationMinutes, cfg.getExtraTimePerHourMinutes(), cfg.getMinimumExtraTimeMinutes());

        if (candidateGradeLevel <= maxGrade) {
            return new PolicyEvaluationResult(
                    "ELIGIBLE",
                    "SSC_GRADE_ELIGIBLE",
                    cfg.getPolicyVersion().getVersionLabel(),
                    cfg.getRuleStatus(),
                    maxGrade,
                    extraMinutes,
                    "বৈধ: SSC পরীক্ষায় সর্বোচ্চ অনুমোদিত শ্রুতিলিপিকার গ্রেড ক্লাস " + maxGrade + " (প্রার্থীর গ্রেড: ক্লাস " + candidateGradeLevel + ")।",
                    "Eligible: SSC policy allows scribes up to Class " + maxGrade + " (candidate is Class " + candidateGradeLevel + ")."
            );
        }

        return new PolicyEvaluationResult(
                "REJECTED",
                "SSC_GRADE_EXCEEDS_MAX",
                cfg.getPolicyVersion().getVersionLabel(),
                cfg.getRuleStatus(),
                maxGrade,
                extraMinutes,
                "বাতিল: SSC পরীক্ষায় সর্বোচ্চ অনুমোদিত শ্রুতিলিপিকার গ্রেড ক্লাস " + maxGrade + ", কিন্তু প্রার্থীর গ্রেড ক্লাস " + candidateGradeLevel + "।",
                "Rejected: Active SSC policy caps scribe qualification at Class " + maxGrade + "; candidate is Class " + candidateGradeLevel + "."
        );
    }
}
