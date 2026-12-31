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
        assertEquals("POLICY_DEMO_POLICY", res.reasonCode());
        assertEquals("PROVISIONAL_ESTIMATE", res.extraTimeStatus());

        // When a verified policy intentionally leaves maxScribeGrade null, it requires authority level check.
        EligibilityRuleRepository rules = mock(EligibilityRuleRepository.class);
        when(rules.findByPolicyVersionIdAndExamLevelIgnoreCase(any(), eq("UNIVERSITY")))
                .thenReturn(Optional.of(new EligibilityRule(pv, "UNIVERSITY", null, 15, 10, 2, 7,
                        "VERIFIED_POLICY", "BN", "EN")));
        ExtraTimeCalculator calculator = new ExtraTimeCalculator();
        EligibilityPolicyService verifiedSvc = new EligibilityPolicyService(mock(PolicyVersionRepository.class), rules,
                List.of(new SscPolicy2025Rule(calculator), new ConfiguredLevelEligibilityRule(calculator)),
                calculator);
        PolicyEvaluationResult verifiedRes = verifiedSvc.evaluateRequestLevel(pv, "UNIVERSITY", 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", verifiedRes.outcome());
        assertEquals("AUTHORITY_LEVEL_CHECK_REQUIRED", verifiedRes.reasonCode());
    }

    @Test
    void mappedSscLevelIsEligibleAtRequestCreation() {
        PolicyEvaluationResult res = serviceWithRules().evaluateRequestLevel(pv, "SSC", 180);
        assertEquals("ELIGIBLE", res.outcome());
        assertEquals(Integer.valueOf(8), res.maxAllowedScribeGrade());
        assertEquals(45, res.extraTimeMinutes());
        assertEquals("VERIFIED_VALUE", res.extraTimeStatus());
    }

    @Test
    void unknownExamLevelDoesNotInventExtraTime() {
        PolicyEvaluationResult res = serviceWithRules().evaluateRequestLevel(pv, "HACKED_LEVEL", 180);
        assertEquals(0, res.extraTimeMinutes());
        assertEquals("PENDING_AUTHORITY_REVIEW", res.extraTimeStatus());
        assertEquals(0, serviceWithRules().calculateExtraTime(pv, "HACKED_LEVEL", 180));
    }

    @Test
    void demoAndUnverifiedRulesNeverProduceAuthoritativeDecisions() {
        EligibilityRuleRepository rules = mock(EligibilityRuleRepository.class);
        when(rules.findByPolicyVersionIdAndExamLevelIgnoreCase(any(), eq("HSC")))
                .thenReturn(Optional.of(new EligibilityRule(pv, "HSC", 10, 15, 10, 2, 7,
                        "DEMO_POLICY", "BN", "EN")));
        when(rules.findByPolicyVersionIdAndExamLevelIgnoreCase(any(), eq("ALIM")))
                .thenReturn(Optional.of(new EligibilityRule(pv, "ALIM", 10, 15, 10, 2, 7,
                        "UNVERIFIED_POLICY", "BN", "EN")));
        ExtraTimeCalculator calculator = new ExtraTimeCalculator();
        EligibilityPolicyService svc = new EligibilityPolicyService(mock(PolicyVersionRepository.class), rules,
                List.of(new SscPolicy2025Rule(calculator), new ConfiguredLevelEligibilityRule(calculator)),
                calculator);

        PolicyEvaluationResult hscReq = svc.evaluateRequestLevel(pv, "HSC", 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", hscReq.outcome());
        assertEquals("PROVISIONAL_ESTIMATE", hscReq.extraTimeStatus());

        PolicyEvaluationResult hscCand = svc.evaluateCandidate(pv, "HSC", 8, 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", hscCand.outcome());
        assertEquals("DEMO_POLICY", hscCand.ruleStatus());

        PolicyEvaluationResult hscOverCap = svc.evaluateCandidate(pv, "HSC", 12, 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", hscOverCap.outcome());

        PolicyEvaluationResult unverified = svc.evaluateCandidate(pv, "ALIM", 8, 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", unverified.outcome());
        assertEquals("UNVERIFIED_POLICY", unverified.ruleStatus());
    }

    @Test
    void policyOutsideEffectiveWindowReturnsExpiredReviewState() {
        PolicyVersion futurePv = new PolicyVersion("2099.1-BD", "Future Policy", null,
                LocalDate.now().plusDays(10), true, false, "Test", "Test");
        EligibilityRuleRepository rules = mock(EligibilityRuleRepository.class);
        when(rules.findByPolicyVersionIdAndExamLevelIgnoreCase(any(), eq("SSC")))
                .thenReturn(Optional.of(new EligibilityRule(futurePv, "SSC", 8, 15, 10, 2, 7,
                        "VERIFIED_POLICY", "BN", "EN")));
        ExtraTimeCalculator calculator = new ExtraTimeCalculator();
        EligibilityPolicyService svc = new EligibilityPolicyService(mock(PolicyVersionRepository.class), rules,
                List.of(new SscPolicy2025Rule(calculator), new ConfiguredLevelEligibilityRule(calculator)),
                calculator);

        PolicyEvaluationResult res = svc.evaluateCandidate(futurePv, "SSC", 8, 180);
        assertEquals("NEEDS_AUTHORITY_REVIEW", res.outcome());
        assertEquals("EXPIRED_POLICY", res.ruleStatus());
        assertEquals("PROVISIONAL_ESTIMATE", res.extraTimeStatus());
    }
}
