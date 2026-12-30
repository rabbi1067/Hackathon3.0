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
        auditLogRepository.save(new AuditLog(
                actor != null ? actor.getId() : null,
                actor != null ? actor.getEmail() : "system",
                action,
                resourceType,
                resourceId,
                detailsRedacted
        ));
    }

    public List<AuditLog> recent() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }

    public List<AuditLog> forResource(String resourceId) {
        return auditLogRepository.findByResourceIdOrderByCreatedAtDesc(resourceId);
    }
}
