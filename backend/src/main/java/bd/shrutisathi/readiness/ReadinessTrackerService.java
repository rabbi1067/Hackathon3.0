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

    /** Every readiness deadline sits at least this many days before the exam. */
    public static final int MIN_DAYS_BEFORE_EXAM = 7;

    /** True when a request was created inside the minimum preparation window. */
    public static boolean isLateRequest(Instant createdAt, Instant examStartsAt) {
        return createdAt != null && examStartsAt != null
                && createdAt.isAfter(examStartsAt.minus(Duration.ofDays(MIN_DAYS_BEFORE_EXAM)));
    }

    @Transactional
    public void initializeTasks(ExaminationRequest request) {
        // Policy target: everything (including the written centre notice) is due
        // at least 7 days before the exam, never 1-5 days before. Sequence is
        // conveyed by sortOrder; a request created inside the 7-day window is
        // flagged late (see ExaminationController) and its tasks read OVERDUE.
        Instant dueAt = request.getExamStartsAt().minus(Duration.ofDays(MIN_DAYS_BEFORE_EXAM));

        List<ReadinessTask> tasks = List.of(
                new ReadinessTask(request, "REQUEST_COMPLETE", "পরীক্ষার আবেদন সম্পন্ন", "Exam request submitted", "EXAMINEE", dueAt, "COMPLETED", 1),
                new ReadinessTask(request, "DISABILITY_EVIDENCE",
                        "প্রতিবন্ধিতার প্রমাণ প্রস্তুত: সুবর্ণ নাগরিক কার্ড অথবা সিভিল সার্জন / উপজেলা স্বাস্থ্য কমপ্লেক্সের সার্টিফিকেট (শুধু স্ট্যাটাস, আপলোড নয়)",
                        "Disability evidence ready: Suborno Nagorik card OR Civil Surgeon / Upazila Health Complex certificate (status only, no upload)",
                        "EXAMINEE", dueAt, "PENDING", 2),
                new ReadinessTask(request, "PRIMARY_MATCH", "প্রাইমারি শ্রুতিলিপিকার নির্বাচন", "Primary scribe nominated", "EXAMINEE", dueAt, "PENDING", 3),
                new ReadinessTask(request, "BACKUP_MATCH", "ব্যাকআপ শ্রুতিলিপিকার নির্বাচন", "Backup scribe nominated", "EXAMINEE", dueAt, "PENDING", 4),
                new ReadinessTask(request, "SCRIBE_ACCEPTANCE", "শ্রুতিলিপিকারের সম্মতি নিশ্চিত", "Scribe acceptance confirmed", "SCRIBE", dueAt, "PENDING", 5),
                new ReadinessTask(request, "GUARDIAN_CONSENT", "অভিভাবকের সম্মতি (অপ্রাপ্তবয়স্ক হলে)", "Guardian safeguarding consent", "SCRIBE", dueAt, "PENDING", 6),
                new ReadinessTask(request, "PRACTICE_MEETING", "প্রস্তুতিমূলক সাক্ষাৎ / অনুশীলন", "Examinee-scribe preparation meeting", "EXAMINEE", dueAt, "PENDING", 7),
                new ReadinessTask(request, "APPLICATION_DRAFT", "বাংলা আবেদনপত্রের খসড়া প্রস্তুত", "Printable Bangla application draft ready", "EXAMINEE", dueAt, "PENDING", 8),
                new ReadinessTask(request, "AUTHORITY_DECISION", "পরীক্ষা কর্তৃপক্ষের অনুমোদন", "Examination authority decision", "AUTHORITY", dueAt, "PENDING", 9),
                new ReadinessTask(request, "CENTRE_NOTIFICATION",
                        "পরীক্ষা কেন্দ্রকে লিখিত নোটিশ (পরীক্ষার অন্তত ৭ দিন আগে)",
                        "Written notice to examination centre (at least 7 days before the exam)",
                        "AUTHORITY", dueAt, "PENDING", 10)
        );
        tasks.get(0).setCompletedAt(Instant.now());
        tasks.get(0).setEvidenceNote("Request created in platform");
        tasks.get(1).setEvidenceNote("Status only: confirm which evidence you hold; never upload the document here.");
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
