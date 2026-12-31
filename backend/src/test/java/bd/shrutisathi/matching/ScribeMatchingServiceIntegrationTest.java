package bd.shrutisathi.matching;

import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.policies.EligibilityPolicyService;
import bd.shrutisathi.policies.PolicyVersion;
import bd.shrutisathi.policies.PolicyVersionRepository;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.Duration;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("local")
class ScribeMatchingServiceIntegrationTest {

    @Autowired private ScribeMatchingService matchingService;
    @Autowired private ExaminationRequestRepository requestRepository;
    @Autowired private PolicyVersionRepository policyVersionRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private EligibilityPolicyService policyService;

    private ExaminationRequest createFreshSscRequest(User examinee) {
        PolicyVersion pv = policyVersionRepository.findFirstByActiveTrueOrderByEffectiveFromDesc().orElseThrow();
        ExaminationRequest r = new ExaminationRequest();
        r.setExaminee(examinee);
        r.setPolicyVersion(pv);
        r.setExamLevel("SSC");
        r.setExamName("SSC Fresh Integration Test");
        r.setSubject("Mathematics");
        r.setExamStartsAt(Instant.now().plus(Duration.ofDays(30)));
        r.setDurationMinutes(180);
        r.setExtraTimeMinutes(45);
        r.setCentreName("Test Centre");
        r.setLocationArea("Mirpur, Dhaka");
        return requestRepository.save(r);
    }

    @Test
    void class9CandidateIsRejectedForSscNomination() {
        User examinee = userRepository.findByEmailIgnoreCase("examinee@shrutisathi.demo").orElseThrow();
        User class9Scribe = userRepository.findByEmailIgnoreCase("scribe3@shrutisathi.demo").orElseThrow();
        ExaminationRequest req = createFreshSscRequest(examinee);

        ApiException ex = assertThrows(ApiException.class, () ->
                matchingService.nominate(req.getId(), class9Scribe.getId(), "PRIMARY", "Supervisor", examinee));
        assertEquals("SSC_GRADE_EXCEEDS_MAX", ex.getCode());
        assertEquals(422, ex.getStatus().value());
    }

    @Test
    void duplicateAndThirdNominationAreBlocked() {
        User examinee = userRepository.findByEmailIgnoreCase("examinee@shrutisathi.demo").orElseThrow();
        User class8Primary = userRepository.findByEmailIgnoreCase("scribe@shrutisathi.demo").orElseThrow();
        User class8Backup = userRepository.findByEmailIgnoreCase("scribe2@shrutisathi.demo").orElseThrow();
        ExaminationRequest req = createFreshSscRequest(examinee);

        matchingService.nominate(req.getId(), class8Primary.getId(), "PRIMARY", "Supervisor", examinee);

        ApiException dup = assertThrows(ApiException.class, () ->
                matchingService.nominate(req.getId(), class8Primary.getId(), "BACKUP", "Supervisor", examinee));
        assertEquals("DUPLICATE_SCRIBE", dup.getCode());

        matchingService.nominate(req.getId(), class8Backup.getId(), "BACKUP", "Supervisor", examinee);

        ApiException third = assertThrows(ApiException.class, () ->
                matchingService.nominate(req.getId(), class8Primary.getId(), "PRIMARY", "Supervisor", examinee));
        assertEquals("SLOT_FILLED", third.getCode());
    }

    @Test
    void unknownAndUniversityLevelsNeedAuthorityReviewNeverEligible() {
        PolicyVersion pv = policyVersionRepository.findFirstByActiveTrueOrderByEffectiveFromDesc().orElseThrow();
        assertEquals("NEEDS_AUTHORITY_REVIEW",
                policyService.evaluateRequestLevel(pv, "HACKED_LEVEL", 180).outcome());
        assertEquals("NEEDS_AUTHORITY_REVIEW",
                policyService.evaluateRequestLevel(pv, "UNIVERSITY", 180).outcome());
        assertEquals("ELIGIBLE", policyService.evaluateRequestLevel(pv, "SSC", 180).outcome());
    }

    @Test
    void concurrentOverlappingInvitationsOnlyReserveOneWindow() throws Exception {
        User examinee = userRepository.findByEmailIgnoreCase("examinee@shrutisathi.demo").orElseThrow();
        User scribe = userRepository.findByEmailIgnoreCase("scribe@shrutisathi.demo").orElseThrow();
        var first = createFreshSscRequest(examinee);
        var second = createFreshSscRequest(examinee);
        Instant start = Instant.now().plus(Duration.ofDays(90));
        first.setExamStartsAt(start);
        second.setExamStartsAt(start.plusSeconds(60));
        requestRepository.saveAllAndFlush(java.util.List.of(first,second));
        var gate = new java.util.concurrent.CyclicBarrier(2);
        try (var pool = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var results = java.util.List.of(first,second).stream().map(request -> pool.submit(() -> {
                gate.await(10,java.util.concurrent.TimeUnit.SECONDS);
                try {
                    matchingService.nominate(request.getId(),scribe.getId(),"PRIMARY","Supervisor",examinee);
                    return "RESERVED";
                } catch (ApiException ex) {
                    return ex.getCode();
                }
            })).toList();
            var outcomes = new java.util.ArrayList<String>();
            for (var result:results) outcomes.add(result.get(20,java.util.concurrent.TimeUnit.SECONDS));
            assertTrue(outcomes.contains("RESERVED"), outcomes.toString());
            assertTrue(outcomes.contains("TIME_CONFLICT"), outcomes.toString());
        }
    }
}
