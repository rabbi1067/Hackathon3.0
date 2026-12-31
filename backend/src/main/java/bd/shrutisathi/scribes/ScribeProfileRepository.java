package bd.shrutisathi.scribes;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScribeProfileRepository extends JpaRepository<ScribeProfile, UUID> {
    Optional<ScribeProfile> findByUserId(UUID userId);
    List<ScribeProfile> findByActiveTrue();
    long countByActiveTrue();

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select x from ScribeProfile x where x.user.id = ?1")
    java.util.Optional<ScribeProfile> lockProfile(UUID id);
}
