package bd.shrutisathi.safeguarding;

import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.users.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "guardian_consents")
public class GuardianConsent {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "match_id", nullable = false, unique = true)
    private ScribeMatch match;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "scribe_id", nullable = false)
    private User scribe;

    @Column(name = "guardian_name", nullable = false, length = 120)
    private String guardianName;

    @Column(name = "guardian_phone_masked", length = 32)
    private String guardianPhoneMasked;

    @Column(name = "token_hash", nullable = false, unique = true, length = 128)
    private String tokenHash;

    @Column(nullable = false, length = 24)
    private String status = "PENDING"; // PENDING, APPROVED, REJECTED, EXPIRED

    @Column(nullable = false)
    private int attempts = 0;

    @Column(name = "max_attempts", nullable = false)
    private int maxAttempts = 5;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "signed_at")
    private Instant signedAt;

    @Column(name = "signature_note", length = 255)
    private String signatureNote;

    @Column(name = "simulated_sms_notice", length = 500)
    private String simulatedSmsNotice;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public GuardianConsent() {}

    public UUID getId() { return id; }
    public ScribeMatch getMatch() { return match; }
    public void setMatch(ScribeMatch match) { this.match = match; }
    public User getScribe() { return scribe; }
    public void setScribe(User scribe) { this.scribe = scribe; }
    public String getGuardianName() { return guardianName; }
    public void setGuardianName(String guardianName) { this.guardianName = guardianName; }
    public String getGuardianPhoneMasked() { return guardianPhoneMasked; }
    public void setGuardianPhoneMasked(String guardianPhoneMasked) { this.guardianPhoneMasked = guardianPhoneMasked; }
    public String getTokenHash() { return tokenHash; }
    public void setTokenHash(String tokenHash) { this.tokenHash = tokenHash; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getAttempts() { return attempts; }
    public void incrementAttempts() { this.attempts++; }
    public int getMaxAttempts() { return maxAttempts; }
    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
    public Instant getSignedAt() { return signedAt; }
    public void setSignedAt(Instant signedAt) { this.signedAt = signedAt; }
    public String getSignatureNote() { return signatureNote; }
    public void setSignatureNote(String signatureNote) { this.signatureNote = signatureNote; }
    public String getSimulatedSmsNotice() { return simulatedSmsNotice; }
    public void setSimulatedSmsNotice(String simulatedSmsNotice) { this.simulatedSmsNotice = simulatedSmsNotice; }
    public Instant getCreatedAt() { return createdAt; }
}
