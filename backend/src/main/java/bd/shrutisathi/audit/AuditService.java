package bd.shrutisathi.audit;

import bd.shrutisathi.users.User;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class AuditService {
    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void record(User actor, String action, String resourceType, String resourceId, String detailsRedacted) {
        record(actor, action, resourceType, resourceId, detailsRedacted, "internal");
    }

    public void record(User actor, String action, String resourceType, String resourceId, String detailsRedacted, String ipAddress) {
        auditLogRepository.save(new AuditLog(
                actor != null ? actor.getId() : null,
                actor != null ? actor.getEmail() : "system",
                action,
                resourceType,
                resourceId,
                detailsRedacted,
                ipAddress != null && !ipAddress.isBlank() ? ipAddress : "unknown"
        ));
    }

    public List<AuditLog> recent() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }

    public List<AuditLog> recentForActor(String actorEmail) {
        return auditLogRepository.findTop100ByActorEmailOrderByCreatedAtDesc(actorEmail);
    }

    public List<AuditLog> forResource(String resourceId) {
        return auditLogRepository.findByResourceIdOrderByCreatedAtDesc(resourceId);
    }
}
