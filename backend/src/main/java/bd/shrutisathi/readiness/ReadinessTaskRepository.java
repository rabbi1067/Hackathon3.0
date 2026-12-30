package bd.shrutisathi.readiness;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReadinessTaskRepository extends JpaRepository<ReadinessTask, UUID> {
    List<ReadinessTask> findByRequestIdOrderBySortOrderAsc(UUID requestId);
    Optional<ReadinessTask> findByRequestIdAndTaskKey(UUID requestId, String taskKey);
}
