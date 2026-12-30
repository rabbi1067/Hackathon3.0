package bd.shrutisathi.policies;

public record PolicyEvaluationResult(
        String outcome,          // ELIGIBLE, REJECTED, NEEDS_AUTHORITY_REVIEW
        String reasonCode,
        String policyVersion,
        String ruleStatus,       // VERIFIED_POLICY, DEMO_POLICY, UNMAPPED
        Integer maxAllowedScribeGrade,
        int extraTimeMinutes,
        String explanationBn,
        String explanationEn
) {}
