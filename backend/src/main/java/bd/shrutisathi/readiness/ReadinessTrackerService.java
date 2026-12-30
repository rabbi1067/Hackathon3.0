package bd.shrutisathi.readiness;

import bd.shrutisathi.examinations.ExaminationRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ReadinessTrackerService {

    private final ReadinessTaskRepository readinessTaskRepository;

    public ReadinessTrackerService(ReadinessTaskRepository readinessTaskRepository) {
        this.readinessTaskRepository = readinessTaskRepository;
    }

    @Transactional
    public void initializeTasks(ExaminationRequest request) {
        Instant examAt = request.getExamStartsAt();
        Instant sevenDaysBefore = examAt.minus(Duration.ofDays(7));
        Instant fiveDaysBefore = examAt.minus(Duration.ofDays(5));
        Instant threeDaysBefore = examAt.minus(Duration.ofDays(3));
        Instant twoDaysBefore = examAt.minus(Duration.ofDays(2));
        Instant oneDayBefore = examAt.minus(Duration.ofDays(1));

        List<ReadinessTask> tasks = List.of(
                new ReadinessTask(request, "REQUEST_COMPLETE", "পরীক্ষার আবেদন সম্পন্ন", "Exam request submitted", "EXAMINEE", sevenDaysBefore, "COMPLETED", 1),
                new ReadinessTask(request, "PRIMARY_MATCH", "প্রাইমারি শ্রুতিলিপিকার নির্বাচন", "Primary scribe nominated", "EXAMINEE", sevenDaysBefore, "PENDING", 2),
                new ReadinessTask(request, "BACKUP_MATCH", "ব্যাকআপ শ্রুতিলিপিকার নির্বাচন", "Backup scribe nominated", "EXAMINEE", sevenDaysBefore, "PENDING", 3),
                new ReadinessTask(request, "SCRIBE_ACCEPTANCE", "শ্রুতিলিপিকারের সম্মতি নিশ্চিত", "Scribe acceptance confirmed", "SCRIBE", fiveDaysBefore, "PENDING", 4),
                new ReadinessTask(request, "GUARDIAN_CONSENT", "অভিভাবকের সম্মতি (অপ্রাপ্তবয়স্ক হলে)", "Guardian safeguarding consent", "SCRIBE", fiveDaysBefore, "PENDING", 5),
                new ReadinessTask(request, "PRACTICE_MEETING", "প্রস্তুতিমূলক সাক্ষাৎ / অনুশীলন", "Examinee-scribe preparation meeting", "EXAMINEE", threeDaysBefore, "PENDING", 6),
                new ReadinessTask(request, "APPLICATION_DRAFT", "বাংলা আবেদনপত্রের খসড়া প্রস্তুত", "Printable Bangla application draft ready", "EXAMINEE", twoDaysBefore, "PENDING", 7),
                new ReadinessTask(request, "AUTHORITY_DECISION", "পরীক্ষা কর্তৃপক্ষের অনুমোদন", "Examination authority decision", "AUTHORITY", twoDaysBefore, "PENDING", 8),
                new ReadinessTask(request, "CENTRE_NOTIFICATION", "পরীক্ষা কেন্দ্রকে অবহিতকরণ", "Examination centre notified", "AUTHORITY", oneDayBefore, "PENDING", 9)
        );
        tasks.get(0).setCompletedAt(Instant.now());
        tasks.get(0).setEvidenceNote("Request created in platform");
        readinessTaskRepository.saveAll(tasks);
    }

    @Transactional
    public void markCompleted(UUID requestId, String taskKey, String evidenceNote) {
        readinessTaskRepository.findByRequestIdAndTaskKey(requestId, taskKey).ifPresent(task -> {
            task.setStatus("COMPLETED");
            task.setCompletedAt(Instant.now());
            task.setEvidenceNote(evidenceNote);
            readinessTaskRepository.save(task);
        });
    }

    @Transactional
    public void markAtRisk(UUID requestId, String taskKey, String note) {
        readinessTaskRepository.findByRequestIdAndTaskKey(requestId, taskKey).ifPresent(task -> {
            if (!"COMPLETED".equals(task.getStatus())) {
                task.setStatus("AT_RISK");
                task.setEvidenceNote(note);
                readinessTaskRepository.save(task);
            }
        });
    }

    public List<ReadinessTask> getTasks(UUID requestId) {
        Instant now = Instant.now();
        List<ReadinessTask> tasks = readinessTaskRepository.findByRequestIdOrderBySortOrderAsc(requestId);
        for (ReadinessTask t : tasks) {
            if (!"COMPLETED".equals(t.getStatus()) && now.isAfter(t.getDueAt())) {
                t.setStatus("OVERDUE");
            } else if (!"COMPLETED".equals(t.getStatus()) && Duration.between(now, t.getDueAt()).toHours() <= 48) {
                if (!"AT_RISK".equals(t.getStatus())) {
                    t.setStatus("AT_RISK");
                }
            }
        }
        return tasks;
    }

    public void reopen(UUID requestId, String... keys) {
        for (String key : keys) {
            readinessTaskRepository.findByRequestIdAndTaskKey(requestId,key).ifPresent(task -> {
                task.setStatus("PENDING");
                task.setCompletedAt(null);
                task.setEvidenceNote(null);
                readinessTaskRepository.save(task);
            });
        }
    }
}
