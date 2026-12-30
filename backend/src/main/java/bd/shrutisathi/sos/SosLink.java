package bd.shrutisathi.sos;

import bd.shrutisathi.examinations.ExaminationRequest;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "sos_links")
public class SosLink {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private ExaminationRequest request;

    @Column(name = "token_hash", nullable = false, unique = true, length = 128)
    private String tokenHash;

    @Column(name = "public_summary", nullable = false, length = 300)
    private String publicSummary;

    @Column(name = "max_uses", nullable = false)
    private int maxUses = 25;

    @Column(name = "use_count", nullable = false)
    private int useCount = 0;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public SosLink() {}

    public UUID getId() { return id; }
    public ExaminationRequest getRequest() { return request; }
    public void setRequest(ExaminationRequest request) { this.request = request; }
    public String getTokenHash() { return tokenHash; }
    public void setTokenHash(String tokenHash) { this.tokenHash = tokenHash; }
    public String getPublicSummary() { return publicSummary; }
    public void setPublicSummary(String publicSummary) { this.publicSummary = publicSummary; }
    public int getMaxUses() { return maxUses; }
    public int getUseCount() { return useCount; }
    public void incrementUseCount() { this.useCount++; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
    public Instant getRevokedAt() { return revokedAt; }
    public void setRevokedAt(Instant revokedAt) { this.revokedAt = revokedAt; }
    public boolean isActive() {
        return revokedAt == null && Instant.now().isBefore(expiresAt) && useCount < maxUses;
    }
}
