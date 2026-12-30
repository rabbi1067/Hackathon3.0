package bd.shrutisathi.examinations;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ExaminationRequestRepository extends JpaRepository<ExaminationRequest, UUID> {
    long countByStatus(String status);
    List<ExaminationRequest> findByExamineeIdOrderByCreatedAtDesc(UUID examineeId);
    List<ExaminationRequest> findAllByOrderByCreatedAtDesc();

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select x from ExaminationRequest x where x.id = ?1")
    java.util.Optional<ExaminationRequest> lockRequest(UUID id);
}
