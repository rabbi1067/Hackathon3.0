package bd.shrutisathi.scribes;

import bd.shrutisathi.users.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "scribe_profiles")
public class ScribeProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "academic_level", nullable = false, length = 40)
    private String academicLevel;

    @Column(name = "grade_level", nullable = false)
    private int gradeLevel;

    @Column(nullable = false, length = 180)
    private String institution;

    @Column(nullable = false, length = 160)
    private String languages;

    @Column(nullable = false, length = 240)
    private String subjects;

    @Column(name = "service_area", nullable = false, length = 120)
    private String serviceArea;

    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @Column(name = "guardian_name", length = 120)
    private String guardianName;

    @Column(name = "guardian_phone_masked", length = 32)
    private String guardianPhoneMasked;

    @Column(name = "availability_summary", nullable = false, length = 200)
    private String availabilitySummary;

    @Column(name = "reliability_score", nullable = false)
    private int reliabilityScore = 85;

    @Column(name = "completed_exams", nullable = false)
    private int completedExams = 0;

    @Column(name = "verification_status", nullable = false, length = 32)
    private String verificationStatus = "VERIFIED";

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "writing_speed_wpm")
    private Integer writingSpeedWpm;

    @Column(name = "symbol_familiarity", length = 160)
    private String symbolFamiliarity;

    @Column(name = "speed_verified", nullable = false)
    private boolean speedVerified = false;

    @Column(name = "available_from")
    private Instant availableFrom;

    @Column(name = "available_until")
    private Instant availableUntil;

    public ScribeProfile() {}

    public ScribeProfile(User user, String academicLevel, int gradeLevel, String institution,
                         String languages, String subjects, String serviceArea, LocalDate dateOfBirth,
                         String guardianName, String guardianPhoneMasked, String availabilitySummary,
                         int reliabilityScore, int completedExams, String verificationStatus) {
        this.user = user;
        this.academicLevel = academicLevel;
        this.gradeLevel = gradeLevel;
        this.institution = institution;
        this.languages = languages;
        this.subjects = subjects;
        this.serviceArea = serviceArea;
        this.dateOfBirth = dateOfBirth;
        this.guardianName = guardianName;
        this.guardianPhoneMasked = guardianPhoneMasked;
        this.availabilitySummary = availabilitySummary;
        this.reliabilityScore = reliabilityScore;
        this.completedExams = completedExams;
        this.verificationStatus = verificationStatus;
    }

    public boolean isUnder18At(LocalDate referenceDate) {
        return dateOfBirth.plusYears(18).isAfter(referenceDate);
    }

    public UUID getId() { return id; }
    public User getUser() { return user; }
    public String getAcademicLevel() { return academicLevel; }
    public int getGradeLevel() { return gradeLevel; }
    public String getInstitution() { return institution; }
    public String getLanguages() { return languages; }
    public String getSubjects() { return subjects; }
    public String getServiceArea() { return serviceArea; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getGuardianName() { return guardianName; }
    public String getGuardianPhoneMasked() { return guardianPhoneMasked; }
    public String getAvailabilitySummary() { return availabilitySummary; }
    public int getReliabilityScore() { return reliabilityScore; }
    public int getCompletedExams() { return completedExams; }
    public String getVerificationStatus() { return verificationStatus; }
    public boolean isActive() { return active; }

    public boolean covers(Instant start, Instant end) {
        return (availableFrom == null || !start.isBefore(availableFrom))
                && (availableUntil == null || !end.isAfter(availableUntil));
    }
    public Instant getAvailableFrom() { return availableFrom; }
    public Instant getAvailableUntil() { return availableUntil; }
    public void schedule(Instant from, Instant until) {
        availableFrom = from;
        availableUntil = until;
        availabilitySummary = from == null ? "Open schedule" : from + " – " + until;
    }
    public void setActive(boolean value) { active = value; }
    public void verify(boolean value) { verificationStatus = value ? "VERIFIED" : "PENDING"; }

    public Integer getWritingSpeedWpm() { return writingSpeedWpm; }
    public void setWritingSpeedWpm(Integer writingSpeedWpm) { this.writingSpeedWpm = writingSpeedWpm; }
    public String getSymbolFamiliarity() { return symbolFamiliarity; }
    public void setSymbolFamiliarity(String symbolFamiliarity) { this.symbolFamiliarity = symbolFamiliarity; }
    public boolean isSpeedVerified() { return speedVerified; }
    public void setSpeedVerified(boolean speedVerified) { this.speedVerified = speedVerified; }
}
