package bd.shrutisathi.directory;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ExamCentreRepository extends JpaRepository<ExamCentre, UUID> {
    List<ExamCentre> findAllByOrderByCreatedAtDesc();
}
