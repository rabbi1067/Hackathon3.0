package bd.shrutisathi.examinations;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ExaminationRequestRepository extends JpaRepository<ExaminationRequest, UUID> {
    List<ExaminationRequest> findByExamineeIdOrderByCreatedAtDesc(UUID examineeId);
    List<ExaminationRequest> findAllByOrderByCreatedAtDesc();
}
