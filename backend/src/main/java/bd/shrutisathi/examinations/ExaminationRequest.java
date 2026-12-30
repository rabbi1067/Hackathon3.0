package bd.shrutisathi.examinations;

import bd.shrutisathi.policies.PolicyVersion;
import bd.shrutisathi.users.User;
import jakarta.persistence.*;
import bd.shrutisathi.common.state.StateMachine;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "examination_requests")
public class ExaminationRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "examinee_id", nullable = false)
    private User examinee;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "policy_version_id", nullable = false)
    private PolicyVersion policyVersion;

    @Column(name = "exam_level", nullable = false, length = 40)
    private String examLevel;

    @Column(name = "exam_name", nullable = false, length = 160)
    private String examName;

    @Column(nullable = false, length = 140)
    private String subject;

    @Column(name = "exam_starts_at", nullable = false)
    private Instant examStartsAt;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "extra_time_minutes", nullable = false)
    private int extraTimeMinutes;

    @Column(name = "centre_name", nullable = false, length = 200)
    private String centreName;

    @Column(name = "location_area", nullable = false, length = 120)
    private String locationArea;

    @Column(name = "preferred_language", nullable = false, length = 80)
    private String preferredLanguage = "Bangla";

    @Column(name = "required_accommodations", length = 500)
    private String requiredAccommodations;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(nullable = false, length = 40)
    private String status = "SUBMITTED";

    @Column(name = "policy_outcome", nullable = false, length = 40)
    private String policyOutcome = "ELIGIBLE";

    @Column(name = "policy_reason_bn", columnDefinition = "TEXT")
    private String policyReasonBn;

    @Column(name = "policy_reason_en", columnDefinition = "TEXT")
    private String policyReasonEn;

    @Column(name = "centre_notified", nullable = false)
    private boolean centreNotified = false;

    @Column(name = "centre_notified_at")
    private Instant centreNotifiedAt;

    @Version
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public ExaminationRequest() {}

    public UUID getId() { return id; }
    public User getExaminee() { return examinee; }
    public void setExaminee(User examinee) { this.examinee = examinee; }
    public PolicyVersion getPolicyVersion() { return policyVersion; }
    public void setPolicyVersion(PolicyVersion policyVersion) { this.policyVersion = policyVersion; }
    public String getExamLevel() { return examLevel; }
    public void setExamLevel(String examLevel) { this.examLevel = examLevel; }
    public String getExamName() { return examName; }
    public void setExamName(String examName) { this.examName = examName; }
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    public Instant getExamStartsAt() { return examStartsAt; }
    public void setExamStartsAt(Instant examStartsAt) { this.examStartsAt = examStartsAt; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public int getExtraTimeMinutes() { return extraTimeMinutes; }
    public void setExtraTimeMinutes(int extraTimeMinutes) { this.extraTimeMinutes = extraTimeMinutes; }
    public String getCentreName() { return centreName; }
    public void setCentreName(String centreName) { this.centreName = centreName; }
    public String getLocationArea() { return locationArea; }
    public void setLocationArea(String locationArea) { this.locationArea = locationArea; }
    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
    public String getRequiredAccommodations() { return requiredAccommodations; }
    public void setRequiredAccommodations(String requiredAccommodations) { this.requiredAccommodations = requiredAccommodations; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getStatus() { return status; }
    public void setStatus(String status) { StateMachine.guardRequest(this.status, status); this.status = status; this.updatedAt = Instant.now(); }
    public String getPolicyOutcome() { return policyOutcome; }
    public void setPolicyOutcome(String policyOutcome) { this.policyOutcome = policyOutcome; }
    public String getPolicyReasonBn() { return policyReasonBn; }
    public void setPolicyReasonBn(String policyReasonBn) { this.policyReasonBn = policyReasonBn; }
    public String getPolicyReasonEn() { return policyReasonEn; }
    public void setPolicyReasonEn(String policyReasonEn) { this.policyReasonEn = policyReasonEn; }
    public boolean isCentreNotified() { return centreNotified; }
    public void setCentreNotified(boolean centreNotified) { this.centreNotified = centreNotified; }
    public Instant getCentreNotifiedAt() { return centreNotifiedAt; }
    public void setCentreNotifiedAt(Instant centreNotifiedAt) { this.centreNotifiedAt = centreNotifiedAt; }
    public Long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
