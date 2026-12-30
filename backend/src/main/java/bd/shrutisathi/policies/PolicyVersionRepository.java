package bd.shrutisathi.policies;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface PolicyVersionRepository extends JpaRepository<PolicyVersion, UUID> {
    Optional<PolicyVersion> findFirstByActiveTrueOrderByEffectiveFromDesc();
    Optional<PolicyVersion> findByVersionLabel(String versionLabel);
}
