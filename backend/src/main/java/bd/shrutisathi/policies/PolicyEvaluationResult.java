package bd.shrutisathi.policies;

public record PolicyEvaluationResult(
        String outcome,          // ELIGIBLE, REJECTED, NEEDS_AUTHORITY_REVIEW
        String reasonCode,
        String policyVersion,
        String ruleStatus,       // VERIFIED_POLICY, DEMO_POLICY, UNVERIFIED_POLICY, EXPIRED_POLICY, UNMAPPED
        Integer maxAllowedScribeGrade,
        int extraTimeMinutes,
        String extraTimeStatus,  // VERIFIED_VALUE, PROVISIONAL_ESTIMATE, PENDING_AUTHORITY_REVIEW, NOT_SUPPORTED
        String explanationBn,
        String explanationEn
) {
    /** Backward-compatible 8-arg constructor inferring extraTimeStatus from ruleStatus. */
    public PolicyEvaluationResult(
            String outcome,
            String reasonCode,
            String policyVersion,
            String ruleStatus,
            Integer maxAllowedScribeGrade,
            int extraTimeMinutes,
            String explanationBn,
            String explanationEn
    ) {
        this(outcome, reasonCode, policyVersion, ruleStatus, maxAllowedScribeGrade, extraTimeMinutes,
                "VERIFIED_POLICY".equalsIgnoreCase(ruleStatus) ? "VERIFIED_VALUE"
                        : ("UNMAPPED".equalsIgnoreCase(ruleStatus) ? "PENDING_AUTHORITY_REVIEW" : "PROVISIONAL_ESTIMATE"),
                explanationBn, explanationEn);
    }
}
