package bd.shrutisathi.scribes;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScribeProfileRepository extends JpaRepository<ScribeProfile, UUID> {
    Optional<ScribeProfile> findByUserId(UUID userId);
    List<ScribeProfile> findByActiveTrue();
}
