package bd.shrutisathi.stories;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SuccessStoryRepository extends JpaRepository<SuccessStory, UUID> {
    List<SuccessStory> findByPublishedTrueOrderBySortOrderAscCreatedAtDesc();
    List<SuccessStory> findAllByOrderBySortOrderAscCreatedAtDesc();
}
