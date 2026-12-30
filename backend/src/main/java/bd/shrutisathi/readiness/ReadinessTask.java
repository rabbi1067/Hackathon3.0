package bd.shrutisathi.readiness;

import bd.shrutisathi.examinations.ExaminationRequest;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "readiness_tasks", uniqueConstraints = @UniqueConstraint(columnNames = {"request_id", "task_key"}))
public class ReadinessTask {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private ExaminationRequest request;

    @Column(name = "task_key", nullable = false, length = 60)
    private String taskKey;

    @Column(name = "title_bn", nullable = false, length = 200)
    private String titleBn;

    @Column(name = "title_en", nullable = false, length = 200)
    private String titleEn;

    @Column(name = "owner_role", nullable = false, length = 32)
    private String ownerRole;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;

    @Column(nullable = false, length = 24)
    private String status = "PENDING"; // COMPLETED, PENDING, AT_RISK, OVERDUE

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "evidence_note", length = 255)
    private String evidenceNote;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public ReadinessTask() {}

    public ReadinessTask(ExaminationRequest request, String taskKey, String titleBn, String titleEn,
                         String ownerRole, Instant dueAt, String status, int sortOrder) {
        this.request = request;
        this.taskKey = taskKey;
        this.titleBn = titleBn;
        this.titleEn = titleEn;
        this.ownerRole = ownerRole;
        this.dueAt = dueAt;
        this.status = status;
        this.sortOrder = sortOrder;
    }

    public UUID getId() { return id; }
    public ExaminationRequest getRequest() { return request; }
    public String getTaskKey() { return taskKey; }
    public String getTitleBn() { return titleBn; }
    public String getTitleEn() { return titleEn; }
    public String getOwnerRole() { return ownerRole; }
    public Instant getDueAt() { return dueAt; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public String getEvidenceNote() { return evidenceNote; }
    public void setEvidenceNote(String evidenceNote) { this.evidenceNote = evidenceNote; }
    public int getSortOrder() { return sortOrder; }
}
