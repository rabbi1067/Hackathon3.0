package bd.shrutisathi.policies;

/**
 * SOLID Open/Closed & Liskov Substitution contract for examination-level eligibility evaluation.
 * New examination levels can be added as new implementations without modifying matching logic.
 */
public interface ScribeEligibilityRule {
    boolean supports(String examLevel);
    PolicyEvaluationResult evaluate(EligibilityRule ruleConfig, int candidateGradeLevel, int examDurationMinutes);
}
