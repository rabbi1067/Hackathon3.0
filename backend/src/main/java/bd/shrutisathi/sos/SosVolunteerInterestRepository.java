package bd.shrutisathi.sos;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SosVolunteerInterestRepository extends JpaRepository<SosVolunteerInterest, UUID> {
    List<SosVolunteerInterest> findAllByOrderByCreatedAtDesc();
    List<SosVolunteerInterest> findByRequestIdOrderByCreatedAtDesc(UUID requestId);
}
