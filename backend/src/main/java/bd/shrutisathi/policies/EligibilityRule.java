package bd.shrutisathi.policies;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "eligibility_rules", uniqueConstraints = @UniqueConstraint(columnNames = {"policy_version_id", "exam_level"}))
public class EligibilityRule {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "policy_version_id", nullable = false)
    private PolicyVersion policyVersion;

    @Column(name = "exam_level", nullable = false, length = 40)
    private String examLevel;

    @Column(name = "max_scribe_grade")
    private Integer maxScribeGrade;

    @Column(name = "extra_time_per_hour_minutes", nullable = false)
    private int extraTimePerHourMinutes = 15;

    @Column(name = "minimum_extra_time_minutes", nullable = false)
    private int minimumExtraTimeMinutes = 10;

    @Column(name = "max_nominations", nullable = false)
    private int maxNominations = 2;

    @Column(name = "readiness_days_before", nullable = false)
    private int readinessDaysBefore = 7;

    @Column(name = "rule_status", nullable = false, length = 32)
    private String ruleStatus = "VERIFIED_POLICY";

    @Column(name = "explanation_bn", nullable = false, columnDefinition = "TEXT")
    private String explanationBn;

    @Column(name = "explanation_en", nullable = false, columnDefinition = "TEXT")
    private String explanationEn;

    public EligibilityRule() {}

    public EligibilityRule(PolicyVersion policyVersion, String examLevel, Integer maxScribeGrade,
                           int extraTimePerHourMinutes, int minimumExtraTimeMinutes, int maxNominations,
                           int readinessDaysBefore, String ruleStatus, String explanationBn, String explanationEn) {
        this.policyVersion = policyVersion;
        this.examLevel = examLevel;
        this.maxScribeGrade = maxScribeGrade;
        this.extraTimePerHourMinutes = extraTimePerHourMinutes;
        this.minimumExtraTimeMinutes = minimumExtraTimeMinutes;
        this.maxNominations = maxNominations;
        this.readinessDaysBefore = readinessDaysBefore;
        this.ruleStatus = ruleStatus;
        this.explanationBn = explanationBn;
        this.explanationEn = explanationEn;
    }

    public UUID getId() { return id; }
    public PolicyVersion getPolicyVersion() { return policyVersion; }
    public String getExamLevel() { return examLevel; }
    public Integer getMaxScribeGrade() { return maxScribeGrade; }
    public int getExtraTimePerHourMinutes() { return extraTimePerHourMinutes; }
    public int getMinimumExtraTimeMinutes() { return minimumExtraTimeMinutes; }
    public int getMaxNominations() { return maxNominations; }
    public int getReadinessDaysBefore() { return readinessDaysBefore; }
    public String getRuleStatus() { return ruleStatus; }
    public String getExplanationBn() { return explanationBn; }
    public String getExplanationEn() { return explanationEn; }
}
