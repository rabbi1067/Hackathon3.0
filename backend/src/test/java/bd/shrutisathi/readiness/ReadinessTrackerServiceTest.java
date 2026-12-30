package bd.shrutisathi.readiness;

import bd.shrutisathi.examinations.ExaminationRequest;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ReadinessTrackerServiceTest {

    @SuppressWarnings("unchecked")
    private List<ReadinessTask> initializedTasks(Instant examAt) {
        ReadinessTaskRepository repo = mock(ReadinessTaskRepository.class);
        ExaminationRequest request = new ExaminationRequest();
        request.setExamStartsAt(examAt);
        new ReadinessTrackerService(repo).initializeTasks(request);
        ArgumentCaptor<List<ReadinessTask>> captor = ArgumentCaptor.forClass(List.class);
        verify(repo).saveAll(captor.capture());
        return captor.getValue();
    }

    @Test
    void everyDeadlineIsAtLeastSevenDaysBeforeExam() {
        Instant examAt = Instant.parse("2027-02-15T04:00:00Z");
        List<ReadinessTask> tasks = initializedTasks(examAt);
        Instant latestAllowed = examAt.minus(Duration.ofDays(7));
        assertFalse(tasks.isEmpty());
        for (ReadinessTask task : tasks) {
            assertFalse(task.getDueAt().isAfter(latestAllowed),
                    task.getTaskKey() + " due " + task.getDueAt() + " is inside the 7-day window");
        }
        ReadinessTask centre = tasks.stream()
                .filter(t -> "CENTRE_NOTIFICATION".equals(t.getTaskKey())).findFirst().orElseThrow();
        assertFalse(centre.getDueAt().isAfter(latestAllowed), "written centre notice must be >=7 days before");
        assertTrue(centre.getTitleEn().contains("Written notice"));
        assertTrue(centre.getTitleEn().contains("7 days"));
    }

    @Test
    void disabilityEvidenceChecklistTaskIsStatusOnly() {
        List<ReadinessTask> tasks = initializedTasks(Instant.parse("2027-02-15T04:00:00Z"));
        ReadinessTask evidence = tasks.stream()
                .filter(t -> "DISABILITY_EVIDENCE".equals(t.getTaskKey())).findFirst().orElseThrow();
        assertEquals("PENDING", evidence.getStatus());
        assertEquals("EXAMINEE", evidence.getOwnerRole());
        assertTrue(evidence.getTitleEn().contains("Suborno Nagorik card"));
        assertTrue(evidence.getTitleEn().contains("Civil Surgeon"));
        assertTrue(evidence.getTitleEn().contains("Upazila"));
        assertTrue(evidence.getTitleEn().contains("no upload"));
        assertTrue(evidence.getEvidenceNote().contains("never upload"));
    }

    @Test
    void lateRequestBoundaryIsSevenDays() {
        Instant examAt = Instant.parse("2027-02-15T04:00:00Z");
        assertFalse(ReadinessTrackerService.isLateRequest(examAt.minus(Duration.ofDays(7)), examAt));
        assertFalse(ReadinessTrackerService.isLateRequest(examAt.minus(Duration.ofDays(30)), examAt));
        assertTrue(ReadinessTrackerService.isLateRequest(
                examAt.minus(Duration.ofDays(7)).plus(Duration.ofHours(1)), examAt));
        assertTrue(ReadinessTrackerService.isLateRequest(examAt.minus(Duration.ofDays(1)), examAt));
    }
}
