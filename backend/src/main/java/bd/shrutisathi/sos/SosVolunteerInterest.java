package bd.shrutisathi.sos;

import bd.shrutisathi.examinations.ExaminationRequest;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * A volunteer-interest submission received through a public SOS link.
 * Synthetic/demo data only: name, grade and institution — never phone,
 * email, or identity documents. Eligibility/authority verification is
 * still required before any matching (status PENDING_VERIFICATION).
 */
@Entity
@Table(name = "sos_volunteer_interests")
public class SosVolunteerInterest {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "sos_link_id", nullable = false)
    private SosLink sosLink;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private ExaminationRequest request;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "grade_level", nullable = false)
    private int gradeLevel;

    @Column(nullable = false, length = 160)
    private String institution;

    @Column(nullable = false, length = 32)
    private String status = "PENDING_VERIFICATION";

    @Column(nullable = false)
    private boolean synthetic = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public SosVolunteerInterest() {}

    public SosVolunteerInterest(SosLink sosLink, ExaminationRequest request,
                                String fullName, int gradeLevel, String institution) {
        this.sosLink = sosLink;
        this.request = request;
        this.fullName = fullName;
        this.gradeLevel = gradeLevel;
        this.institution = institution;
    }

    public UUID getId() { return id; }
    public SosLink getSosLink() { return sosLink; }
    public ExaminationRequest getRequest() { return request; }
    public String getFullName() { return fullName; }
    public int getGradeLevel() { return gradeLevel; }
    public String getInstitution() { return institution; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public boolean isSynthetic() { return synthetic; }
    public Instant getCreatedAt() { return createdAt; }
}
