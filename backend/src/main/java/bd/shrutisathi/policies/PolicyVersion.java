package bd.shrutisathi.policies;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "policy_versions")
public class PolicyVersion {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "version_label", nullable = false, unique = true, length = 40)
    private String versionLabel;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "source_url", length = 500)
    private String sourceUrl;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "effective_to")
    private LocalDate effectiveTo;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "demo_policy", nullable = false)
    private boolean demoPolicy;

    @Column(name = "approved_by", length = 120)
    private String approvedBy;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public PolicyVersion() {}

    public PolicyVersion(String versionLabel, String title, String sourceUrl, LocalDate effectiveFrom,
                         boolean active, boolean demoPolicy, String approvedBy, String notes) {
        this.versionLabel = versionLabel;
        this.title = title;
        this.sourceUrl = sourceUrl;
        this.effectiveFrom = effectiveFrom;
        this.active = active;
        this.demoPolicy = demoPolicy;
        this.approvedBy = approvedBy;
        this.notes = notes;
    }

    public UUID getId() { return id; }
    public String getVersionLabel() { return versionLabel; }
    public String getTitle() { return title; }
    public String getSourceUrl() { return sourceUrl; }
    public LocalDate getEffectiveFrom() { return effectiveFrom; }
    public LocalDate getEffectiveTo() { return effectiveTo; }
    public boolean isActive() { return active; }
    public boolean isDemoPolicy() { return demoPolicy; }
    public String getApprovedBy() { return approvedBy; }
    public String getNotes() { return notes; }
}
