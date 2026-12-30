package bd.shrutisathi.matching;

import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.users.User;
import jakarta.persistence.*;
import bd.shrutisathi.common.state.StateMachine;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "scribe_matches", uniqueConstraints = @UniqueConstraint(columnNames = {"request_id", "scribe_id"}))
public class ScribeMatch {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private ExaminationRequest request;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "scribe_id", nullable = false)
    private User scribe;

    @Column(name = "slot_type", nullable = false, length = 20)
    private String slotType; // PRIMARY or BACKUP

    @Column(nullable = false, length = 40)
    private String status = "NOMINATED"; // NOMINATED, ACCEPTED, APPROVED, REJECTED, WITHDRAWN, PROMOTED

    @Column(name = "match_score", nullable = false)
    private int matchScore;

    @Column(name = "match_explanation", nullable = false, columnDefinition = "TEXT")
    private String matchExplanation;

    @Column(name = "matched_via_sos", nullable = false)
    private boolean matchedViaSos = false;

    @Column(name = "chaperone_name", length = 120)
    private String chaperoneName;

    @Column(name = "safeguarding_required", nullable = false)
    private boolean safeguardingRequired = false;

    @Column(name = "safeguarding_cleared", nullable = false)
    private boolean safeguardingCleared = false;

    @Column(name = "authority_decision", nullable = false, length = 32)
    private String authorityDecision = "PENDING";

    @Column(name = "authority_reason", columnDefinition = "TEXT")
    private String authorityReason;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "authority_decided_by")
    private User authorityDecidedBy;

    @Column(name = "authority_decided_at")
    private Instant authorityDecidedAt;

    @Column(name = "exam_window_start", nullable = false)
    private Instant examWindowStart;

    @Column(name = "exam_window_end", nullable = false)
    private Instant examWindowEnd;

    @Version
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public ScribeMatch() {}

    public UUID getId() { return id; }
    public ExaminationRequest getRequest() { return request; }
    public void setRequest(ExaminationRequest request) { this.request = request; }
    public User getScribe() { return scribe; }
    public void setScribe(User scribe) { this.scribe = scribe; }
    public String getSlotType() { return slotType; }
    public void setSlotType(String slotType) { this.slotType = slotType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { StateMachine.guardMatch(this.status, status); this.status = status; this.updatedAt = Instant.now(); }
    public int getMatchScore() { return matchScore; }
    public void setMatchScore(int matchScore) { this.matchScore = matchScore; }
    public String getMatchExplanation() { return matchExplanation; }
    public void setMatchExplanation(String matchExplanation) { this.matchExplanation = matchExplanation; }
    public boolean isMatchedViaSos() { return matchedViaSos; }
    public void setMatchedViaSos(boolean matchedViaSos) { this.matchedViaSos = matchedViaSos; }
    public String getChaperoneName() { return chaperoneName; }
    public void setChaperoneName(String chaperoneName) { this.chaperoneName = chaperoneName; }
    public boolean isSafeguardingRequired() { return safeguardingRequired; }
    public void setSafeguardingRequired(boolean safeguardingRequired) { this.safeguardingRequired = safeguardingRequired; }
    public boolean isSafeguardingCleared() { return safeguardingCleared; }
    public void setSafeguardingCleared(boolean safeguardingCleared) { this.safeguardingCleared = safeguardingCleared; }
    public String getAuthorityDecision() { return authorityDecision; }
    public void setAuthorityDecision(String authorityDecision) { this.authorityDecision = authorityDecision; }
    public String getAuthorityReason() { return authorityReason; }
    public void setAuthorityReason(String authorityReason) { this.authorityReason = authorityReason; }
    public User getAuthorityDecidedBy() { return authorityDecidedBy; }
    public void setAuthorityDecidedBy(User authorityDecidedBy) { this.authorityDecidedBy = authorityDecidedBy; }
    public Instant getAuthorityDecidedAt() { return authorityDecidedAt; }
    public void setAuthorityDecidedAt(Instant authorityDecidedAt) { this.authorityDecidedAt = authorityDecidedAt; }
    public Instant getExamWindowStart() { return examWindowStart; }
    public void setExamWindowStart(Instant examWindowStart) { this.examWindowStart = examWindowStart; }
    public Instant getExamWindowEnd() { return examWindowEnd; }
    public void setExamWindowEnd(Instant examWindowEnd) { this.examWindowEnd = examWindowEnd; }
    public Long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
