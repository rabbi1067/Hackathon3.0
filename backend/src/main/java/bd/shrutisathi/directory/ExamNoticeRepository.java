package bd.shrutisathi.directory;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ExamNoticeRepository extends JpaRepository<ExamNotice, UUID> {
    List<ExamNotice> findByPublishedTrueOrderByCreatedAtDesc();
    List<ExamNotice> findAllByOrderByCreatedAtDesc();
}
