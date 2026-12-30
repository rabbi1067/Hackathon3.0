package bd.shrutisathi.policies;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EligibilityRuleRepository extends JpaRepository<EligibilityRule, UUID> {
    List<EligibilityRule> findByPolicyVersionId(UUID policyVersionId);
    Optional<EligibilityRule> findByPolicyVersionIdAndExamLevelIgnoreCase(UUID policyVersionId, String examLevel);
}
