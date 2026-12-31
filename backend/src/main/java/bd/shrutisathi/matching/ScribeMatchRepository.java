package bd.shrutisathi.matching;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScribeMatchRepository extends JpaRepository<ScribeMatch, UUID> {
    List<ScribeMatch> findByRequestIdOrderBySlotTypeAsc(UUID requestId);
    List<ScribeMatch> findByRequestIdInOrderBySlotTypeAsc(Collection<UUID> requestIds);
    List<ScribeMatch> findByScribeIdOrderByCreatedAtDesc(UUID scribeId);
    Optional<ScribeMatch> findByRequestIdAndScribeId(UUID requestId, UUID scribeId);

    @Query("SELECT m FROM ScribeMatch m WHERE m.scribe.id = :scribeId " +
           "AND m.status IN ('NOMINATED', 'ACCEPTED', 'APPROVED', 'PROMOTED') " +
           "AND m.examWindowStart < :windowEnd AND m.examWindowEnd > :windowStart")
    List<ScribeMatch> findConflictingAssignments(@Param("scribeId") UUID scribeId,
                                                 @Param("windowStart") Instant windowStart,
                                                 @Param("windowEnd") Instant windowEnd);
}
