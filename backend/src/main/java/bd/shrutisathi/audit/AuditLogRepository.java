package bd.shrutisathi.audit;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    List<AuditLog> findTop100ByOrderByCreatedAtDesc();
    List<AuditLog> findTop100ByActorEmailOrderByCreatedAtDesc(String actorEmail);
    List<AuditLog> findByResourceIdOrderByCreatedAtDesc(String resourceId);
    java.util.Optional<AuditLog> findTopByOrderByCreatedAtDesc();
    List<AuditLog> findAllByOrderByCreatedAtAsc();
}
