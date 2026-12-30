package bd.shrutisathi.safeguarding;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface GuardianConsentRepository extends JpaRepository<GuardianConsent, UUID> {
    Optional<GuardianConsent> findByMatchId(UUID matchId);
    Optional<GuardianConsent> findByTokenHash(String tokenHash);
}
