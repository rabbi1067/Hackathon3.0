package bd.shrutisathi.audit;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "audit_logs")
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "actor_id")
    private UUID actorId;

    @Column(name = "actor_email", length = 160)
    private String actorEmail;

    @Column(nullable = false, length = 80)
    private String action;

    @Column(name = "resource_type", nullable = false, length = 60)
    private String resourceType;

    @Column(name = "resource_id", length = 80)
    private String resourceId;

    @Column(name = "details_redacted", columnDefinition = "TEXT")
    private String detailsRedacted;

    @Column(name = "ip_address", length = 64)
    private String ipAddress;

    @Column(name = "prev_hash", length = 64)
    private String prevHash;

    @Column(name = "curr_hash", length = 64)
    private String currHash;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public AuditLog() {}

    public AuditLog(UUID actorId, String actorEmail, String action, String resourceType,
                    String resourceId, String detailsRedacted) {
        this(actorId, actorEmail, action, resourceType, resourceId, detailsRedacted, "internal");
    }

    public AuditLog(UUID actorId, String actorEmail, String action, String resourceType,
                    String resourceId, String detailsRedacted, String ipAddress) {
        this.actorId = actorId;
        this.actorEmail = actorEmail;
        this.action = action;
        this.resourceType = resourceType;
        this.resourceId = resourceId;
        this.detailsRedacted = detailsRedacted;
        this.ipAddress = ipAddress;
    }

    public UUID getId() { return id; }
    public UUID getActorId() { return actorId; }
    public String getActorEmail() { return actorEmail; }
    public String getAction() { return action; }
    public String getResourceType() { return resourceType; }
    public String getResourceId() { return resourceId; }
    public String getDetailsRedacted() { return detailsRedacted; }
    public String getIpAddress() { return ipAddress != null ? ipAddress : "internal"; }
    public Instant getCreatedAt() { return createdAt; }
    public String getPrevHash() { return prevHash; }
    public String getCurrHash() { return currHash; }
    public void setPrevHash(String prevHash) { this.prevHash = prevHash; }
    public void setCurrHash(String currHash) { this.currHash = currHash; }
}
