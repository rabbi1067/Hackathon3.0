package bd.shrutisathi.policies;

import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import static org.junit.jupiter.api.Assertions.assertEquals;

class SscPolicy2025RuleTest {

    private final SscPolicy2025Rule rule = new SscPolicy2025Rule(new ExtraTimeCalculator());

    private EligibilityRule buildSscRule() {
        PolicyVersion pv = new PolicyVersion("2025.1-BD", "Policy 2025", null,
                LocalDate.of(2025, 12, 1), true, false, "Test", "Test");
        return new EligibilityRule(pv, "SSC", 8, 15, 10, 2, 7,
                "VERIFIED_POLICY", "BN", "EN");
    }

    @Test
    void class8IsEligibleForSsc() {
        PolicyEvaluationResult res = rule.evaluate(buildSscRule(), 8, 180);
        assertEquals("ELIGIBLE", res.outcome());
        assertEquals(45, res.extraTimeMinutes());
        assertEquals("2025.1-BD", res.policyVersion());
    }

    @Test
    void class9IsRejectedForSsc() {
        PolicyEvaluationResult res = rule.evaluate(buildSscRule(), 9, 180);
        assertEquals("REJECTED", res.outcome());
        assertEquals("SSC_GRADE_EXCEEDS_MAX", res.reasonCode());
    }
}
