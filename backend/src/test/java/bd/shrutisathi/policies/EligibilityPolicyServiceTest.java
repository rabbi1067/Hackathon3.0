package bd.shrutisathi.policies;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class EligibilityPolicyServiceTest {

    private final PolicyVersion pv = new PolicyVersion("2025.1-BD", "Policy 2025", null,
            LocalDate.of(2025, 12, 1), true, false, "Test", "Test");

    private EligibilityPolicyService serviceWithRules() {
        EligibilityRuleRepository rules = mock(EligibilityRuleRepository.class);
        when(rules.findByPolicyVersionIdAndExamLevelIgnoreCase(any(), eq("SSC")))
                .thenReturn(Optional.of(new EligibilityRule(pv, "SSC", 8, 15, 10, 2, 7,
                        "VERIFIED_POLICY", "BN", "EN")));
        when(rules.findByPolicyVersionIdAndExamLevelIgnoreCase(any(), eq("UNIVERSITY")))
                .thenReturn(Optional.of(new EligibilityRule(pv, "UNIVERSITY", null, 15, 10, 2, 7,
                        "DEMO_POLICY", "BN", "EN")));
        when(rules.findByPolicyVersionIdAndExamLevelIgnoreCase(any(), eq("HACKED_LEVEL")))
                .thenReturn(Optional.empty());
        ExtraTimeCalculator calculator = new ExtraTimeCalculator();
        return new EligibilityPolicyService(mock(PolicyVersionRepository.class), rules,
                List.of(new SscPolicy2025Rule(calculator), new ConfiguredLevelEligibilityRule(calculator)),
                calculator);
    }

    @Test
    void unknownExamLevelIsNotEligibleAtRequestCreation() {
        PolicyEvaluationResult res = serviceWithRules().evaluateRequestLevel(pv, "HACKED_LEVEL", 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", res.outcome());
        assertNotEquals("ELIGIBLE", res.outcome());
        assertEquals("UNMAPPED_EXAM_LEVEL", res.reasonCode());
    }

    @Test
    void unknownExamLevelCandidateIsNotEligible() {
        PolicyEvaluationResult res = serviceWithRules().evaluateCandidate(pv, "HACKED_LEVEL", 8, 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", res.outcome());
    }

    @Test
    void universityLevelNeedsAuthorityReview() {
        PolicyEvaluationResult res = serviceWithRules().evaluateRequestLevel(pv, "UNIVERSITY", 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", res.outcome());
        assertEquals("AUTHORITY_LEVEL_CHECK_REQUIRED", res.reasonCode());
    }

    @Test
    void mappedSscLevelIsEligibleAtRequestCreation() {
        PolicyEvaluationResult res = serviceWithRules().evaluateRequestLevel(pv, "SSC", 180);
        assertEquals("ELIGIBLE", res.outcome());
        assertEquals(Integer.valueOf(8), res.maxAllowedScribeGrade());
        assertEquals(45, res.extraTimeMinutes());
    }
}
