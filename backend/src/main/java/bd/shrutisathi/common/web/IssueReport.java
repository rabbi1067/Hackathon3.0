package bd.shrutisathi.common.web;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="issue_reports")
class IssueReport {
    @Id @GeneratedValue(strategy=GenerationType.UUID)
    UUID id;
    @Column(name="reporter_id")
    UUID reporter;
    String category;
    @Column(columnDefinition="text")
    String description;
    String status = "OPEN";
    @Column(name="created_at")
    Instant created = Instant.now();
    protected IssueReport() {}
}

interface ReportRepository extends org.springframework.data.jpa.repository.JpaRepository<IssueReport, UUID> {
    java.util.List<IssueReport> findByReporterOrderByCreatedDesc(UUID reporter);
    java.util.List<IssueReport> findAllByOrderByCreatedDesc();
}
