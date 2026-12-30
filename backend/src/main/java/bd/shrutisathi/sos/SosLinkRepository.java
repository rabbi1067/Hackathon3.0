package bd.shrutisathi.sos;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SosLinkRepository extends JpaRepository<SosLink, UUID> {
    Optional<SosLink> findByTokenHash(String tokenHash);
    List<SosLink> findByRequestIdOrderByCreatedAtDesc(UUID requestId);
}
