package bd.shrutisathi.common.seed;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.matching.ScribeMatchingService;
import bd.shrutisathi.policies.EligibilityRule;
import bd.shrutisathi.policies.EligibilityRuleRepository;
import bd.shrutisathi.policies.PolicyVersion;
import bd.shrutisathi.policies.PolicyVersionRepository;
import bd.shrutisathi.readiness.ReadinessTrackerService;
import bd.shrutisathi.safeguarding.GuardianConsentService;
import bd.shrutisathi.common.security.TokenHasher;
import bd.shrutisathi.scribes.ScribeProfile;
import bd.shrutisathi.scribes.ScribeProfileRepository;
import bd.shrutisathi.sos.SosLink;
import bd.shrutisathi.sos.SosLinkRepository;
import bd.shrutisathi.sos.SosVolunteerInterest;
import bd.shrutisathi.sos.SosVolunteerInterestRepository;
import bd.shrutisathi.directory.ExamCentre;
import bd.shrutisathi.directory.ExamCentreRepository;
import bd.shrutisathi.directory.ExamNotice;
import bd.shrutisathi.directory.ExamNoticeRepository;
import bd.shrutisathi.stories.SuccessStory;
import bd.shrutisathi.stories.SuccessStoryRepository;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserPreference;
import bd.shrutisathi.users.UserPreferenceRepository;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;

@Component
public class DemoDataSeeder implements CommandLineRunner {

    private final boolean demoMode;
    private final UserRepository userRepository;
    private final UserPreferenceRepository preferenceRepository;
    private final PolicyVersionRepository policyVersionRepository;
    private final EligibilityRuleRepository eligibilityRuleRepository;
    private final ScribeProfileRepository scribeProfileRepository;
    private final ExaminationRequestRepository requestRepository;
    private final ScribeMatchRepository matchRepository;
    private final ReadinessTrackerService readinessTrackerService;
    private final ScribeMatchingService matchingService;
    private final GuardianConsentService guardianConsentService;
    private final AuditService auditService;
    private final SosLinkRepository sosLinkRepository;
    private final SosVolunteerInterestRepository sosVolunteerInterestRepository;
    private final SuccessStoryRepository successStoryRepository;
    private final ExamCentreRepository examCentreRepository;
    private final ExamNoticeRepository examNoticeRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(@Value("${app.demo-mode:true}") boolean demoMode,
                          UserRepository userRepository,
                          UserPreferenceRepository preferenceRepository,
                          PolicyVersionRepository policyVersionRepository,
                          EligibilityRuleRepository eligibilityRuleRepository,
                          ScribeProfileRepository scribeProfileRepository,
                          ExaminationRequestRepository requestRepository,
                          ScribeMatchRepository matchRepository,
                          ReadinessTrackerService readinessTrackerService,
                          ScribeMatchingService matchingService,
                          GuardianConsentService guardianConsentService,
                          AuditService auditService,
                          SosLinkRepository sosLinkRepository,
                          SosVolunteerInterestRepository sosVolunteerInterestRepository,
                          SuccessStoryRepository successStoryRepository,
                          ExamCentreRepository examCentreRepository,
                          ExamNoticeRepository examNoticeRepository,
                          PasswordEncoder passwordEncoder) {
        this.demoMode = demoMode;
        this.userRepository = userRepository;
        this.preferenceRepository = preferenceRepository;
        this.policyVersionRepository = policyVersionRepository;
        this.eligibilityRuleRepository = eligibilityRuleRepository;
        this.scribeProfileRepository = scribeProfileRepository;
        this.requestRepository = requestRepository;
        this.matchRepository = matchRepository;
        this.readinessTrackerService = readinessTrackerService;
        this.matchingService = matchingService;
        this.guardianConsentService = guardianConsentService;
        this.auditService = auditService;
        this.sosLinkRepository = sosLinkRepository;
        this.sosVolunteerInterestRepository = sosVolunteerInterestRepository;
        this.successStoryRepository = successStoryRepository;
        this.examCentreRepository = examCentreRepository;
        this.examNoticeRepository = examNoticeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        // Policy seeding is always-on and idempotent: eligibility rules must
        // exist even when demo accounts are disabled.
        PolicyVersion pv = seedPolicyIfAbsent();
        if (!demoMode || pv == null) {
            return;
        }

        // 2. Seed synthetic demo users (NO real PII), idempotent per email so
        // a restart or a pre-existing real user never blocks demo seeding.
        String demoPw = passwordEncoder.encode("DemoPass@2026");

        User examinee = seedDemoUser("তাসনিয়া রহমান (Demo Examinee)", "examinee@shrutisathi.demo", demoPw,
                "+8801700-001001", UserRole.EXAMINEE);
        User scribe1 = seedDemoUser("রাফি আহমেদ — ক্লাস ৮ (Demo Scribe)", "scribe@shrutisathi.demo", demoPw,
                "+8801800-002001", UserRole.SCRIBE);
        User scribe2 = seedDemoUser("মিম আক্তার — ক্লাস ৮ (Backup Scribe)", "scribe2@shrutisathi.demo", demoPw,
                "+8801800-002002", UserRole.SCRIBE);
        User scribe3 = seedDemoUser("তানভীর হাসান — ক্লাস ৯ (Ineligible for SSC)", "scribe3@shrutisathi.demo", demoPw,
                "+8801800-002003", UserRole.SCRIBE);
        User authority = seedDemoUser("ড. নাসরিন সুলতানা (Exam Authority)", "authority@shrutisathi.demo", demoPw,
                "+8801900-003001", UserRole.AUTHORITY);
        User admin = seedDemoUser("সিস্টেম অ্যাডমিন (Demo Admin)", "admin@shrutisathi.demo", demoPw,
                "+8801900-004001", UserRole.ADMIN);
        seedDemoUser("সুপার অ্যাডমিন (Demo Super Admin)", "superadmin@shrutisathi.demo", demoPw,
                "+8801900-004002", UserRole.SUPER_ADMIN);

        // 3. Seed scribe profiles (synthetic), once per scribe user
        if (scribeProfileRepository.findByUserId(scribe1.getId()).isEmpty()) scribeProfileRepository.save(new ScribeProfile(
                scribe1, "CLASS_8", 8, "Dhaka Ideal School (Demo)",
                "Bangla, English", "General Mathematics, Bangla, English, Science",
                "Mirpur, Dhaka", LocalDate.of(2012, 5, 14),
                "কামাল আহমেদ (Guardian Demo)", "+8801700-009101",
                "Available mornings (09:00–14:00)", 94, 4, "VERIFIED"));

        if (scribeProfileRepository.findByUserId(scribe2.getId()).isEmpty()) scribeProfileRepository.save(new ScribeProfile(
                scribe2, "CLASS_8", 8, "Uttara Model High School (Demo)",
                "Bangla, English", "General Mathematics, Bangladesh & Global Studies, English",
                "Mirpur, Dhaka", LocalDate.of(2012, 8, 22),
                "সালমা বেগম (Guardian Demo)", "+8801700-009102",
                "Available full day on exam dates", 91, 3, "VERIFIED"));

        // Deliberately Class 9 so judges can see SSC policy rejection in live UI!
        if (scribeProfileRepository.findByUserId(scribe3.getId()).isEmpty()) scribeProfileRepository.save(new ScribeProfile(
                scribe3, "CLASS_9", 9, "Dhanmondi Govt Boys School (Demo)",
                "Bangla, English", "General Mathematics, Physics, ICT",
                "Mirpur, Dhaka", LocalDate.of(2010, 3, 10),
                "জাহাঙ্গীর হাসান (Guardian Demo)", "+8801700-009103",
                "Available mornings", 88, 2, "VERIFIED"));

        // Showcase request/SOS are seeded once; on restart only the
        // count-guarded directory content below is topped up.
        if (requestRepository.count() > 0) {
            seedDirectoryContent();
            return;
        }

        // 4. Seed one complete showcase examination request
        Instant examAt = Instant.now().plus(Duration.ofDays(9));
        ExaminationRequest demoReq = new ExaminationRequest();
        demoReq.setExaminee(examinee);
        demoReq.setPolicyVersion(pv);
        demoReq.setExamLevel("SSC");
        demoReq.setExamName("SSC Board Examination 2026 (DEMO DATA)");
        demoReq.setSubject("General Mathematics");
        demoReq.setExamStartsAt(examAt);
        demoReq.setDurationMinutes(180);
        demoReq.setExtraTimeMinutes(45);
        demoReq.setCentreName("Mirpur Govt Girls High School Centre (Demo)");
        demoReq.setLocationArea("Mirpur, Dhaka");
        demoReq.setPreferredLanguage("Bangla");
        demoReq.setRequiredAccommodations("Separate quiet seating, large-print question sheet, verified Class 8 scribe");
        demoReq.setNotes("Synthetic demonstration record prepared for SEU CS SPARK 2026 judging.");
        demoReq.setStatus("AUTHORITY_REVIEW");
        demoReq.setPolicyOutcome("ELIGIBLE");
        demoReq.setPolicyReasonBn("SSC পরীক্ষায় সর্বোচ্চ অনুমোদিত শ্রুতিলিপিকার গ্রেড ক্লাস ৮। ৩ ঘণ্টার (১৮০ মি.) পরীক্ষায় অতিরিক্ত ৪৫ মিনিট।");
        demoReq.setPolicyReasonEn("SSC policy caps scribe qualification at Class 8. 180-minute exam grants 45 extra minutes (15 min/hr).");
        demoReq = requestRepository.save(demoReq);

        readinessTrackerService.initializeTasks(demoReq);

        // Seeded match scores/explanations come from the exact live scoring
        // code (findCandidates), never hand-written numbers. Computed before
        // the matches exist so no schedule conflict distorts them. The seeded
        // request stays AUTHORITY_REVIEW: no APPROVED seed without an approved
        // primary scribe.
        var seededCandidates = matchingService.findCandidates(demoReq);
        var primaryCandidate = seededCandidates.stream()
                .filter(c -> scribe1.getId().equals(c.get("scribeUserId"))).findFirst().orElseThrow();
        var backupCandidate = seededCandidates.stream()
                .filter(c -> scribe2.getId().equals(c.get("scribeUserId"))).findFirst().orElseThrow();

        // Primary match (accepted, safeguarding consent pending)
        ScribeMatch primary = new ScribeMatch();
        primary.setRequest(demoReq);
        primary.setScribe(scribe1);
        primary.setSlotType("PRIMARY");
        primary.setStatus("ACCEPTED");
        primary.setMatchScore((Integer) primaryCandidate.get("matchScore"));
        primary.setMatchExplanation((String) primaryCandidate.get("scoreExplanation"));
        primary.setChaperoneName("মোঃ রফিকুল ইসলাম — স্কুল শিক্ষক (Demo Chaperone)");
        primary.setSafeguardingRequired(true);
        primary.setSafeguardingCleared(false);
        primary.setExamWindowStart(examAt);
        primary.setExamWindowEnd(examAt.plus(Duration.ofMinutes(225)));
        primary = matchRepository.save(primary);

        guardianConsentService.createConsentLink(primary);

        // Backup match (nominated & ready for atomic promotion demo!)
        ScribeMatch backup = new ScribeMatch();
        backup.setRequest(demoReq);
        backup.setScribe(scribe2);
        backup.setSlotType("BACKUP");
        backup.setStatus("ACCEPTED");
        backup.setMatchScore((Integer) backupCandidate.get("matchScore"));
        backup.setMatchExplanation((String) backupCandidate.get("scoreExplanation"));
        backup.setChaperoneName("ফারজানা ইয়াসমিন — অভিভাবক প্রতিনিধি (Demo Chaperone)");
        backup.setSafeguardingRequired(true);
        backup.setSafeguardingCleared(true);
        backup.setExamWindowStart(examAt);
        backup.setExamWindowEnd(examAt.plus(Duration.ofMinutes(225)));
        matchRepository.save(backup);

        readinessTrackerService.markCompleted(demoReq.getId(), "PRIMARY_MATCH", "Primary nominated: " + scribe1.getFullName());
        readinessTrackerService.markCompleted(demoReq.getId(), "BACKUP_MATCH", "Backup nominated: " + scribe2.getFullName());
        readinessTrackerService.markCompleted(demoReq.getId(), "SCRIBE_ACCEPTANCE", "Both primary and backup accepted availability");
        readinessTrackerService.markCompleted(demoReq.getId(), "APPLICATION_DRAFT", "Printable Bangla draft generated (not official approval)");

        // 5. Seed one privacy-safe demo SOS link + 2 synthetic volunteer interest records
        SosLink demoSos = new SosLink();
        demoSos.setRequest(demoReq);
        demoSos.setTokenHash(TokenHasher.sha256Hex("demo-sos-link-2026"));
        demoSos.setPublicSummary(demoReq.getExamLevel() + " volunteer scribe needed in " + demoReq.getLocationArea()
                + " (" + demoReq.getPreferredLanguage() + ", " + demoReq.getDurationMinutes() + " min)");
        demoSos.setExpiresAt(Instant.now().plus(Duration.ofDays(14)));
        demoSos.incrementUseCount();
        demoSos.incrementUseCount();
        demoSos = sosLinkRepository.save(demoSos);

        sosVolunteerInterestRepository.save(new SosVolunteerInterest(
                demoSos, demoReq, "নুসরাত জাহান (Demo Volunteer)", 8, "Mirpur Girls High School (Demo)"));
        sosVolunteerInterestRepository.save(new SosVolunteerInterest(
                demoSos, demoReq, "সাদমান সাকিব (Demo Volunteer)", 8, "Mohammadpur Model School (Demo)"));

        seedDirectoryContent();

        auditService.record(admin, "DEMO_DATA_SEEDED", "System", demoReq.getId().toString(),
                "Seeded synthetic demo users, policy 2025.1-BD, Class 8/9 scribes, showcase SSC request, demo SOS interests, stories, centres, and notices");
    }

    /** Always-on, idempotent policy seeding (independent of demo mode). */
    private PolicyVersion seedPolicyIfAbsent() {
        var existing = policyVersionRepository.findByVersionLabel("2025.1-BD");
        if (existing.isPresent()) {
            return existing.get();
        }
        if (policyVersionRepository.count() > 0) {
            return policyVersionRepository.findFirstByActiveTrueOrderByEffectiveFromDesc().orElse(null);
        }
        // 1. Seed versioned official policy 2025.1
        PolicyVersion pv = policyVersionRepository.save(new PolicyVersion(
                "2025.1-BD",
                "Policy on Scribe Services for Public and Class Examinations — 2025",
                "https://dhakaeducationboard.gov.bd/data/20251222104111802906.pdf",
                LocalDate.of(2025, 12, 1),
                true,
                false,
                "Configured from official annex summary (verify locally before production)",
                "SSC annex row specifies max Class 8. Extra time: 15 min/hour, proportional < 1 hour, minimum 10 min. "
                        + "Up to two scribe nominations permitted. 7-day preparation tracker is an internal target."
        ));

        eligibilityRuleRepository.save(new EligibilityRule(
                pv, "SSC", 8, 15, 10, 2, 7, "VERIFIED_POLICY",
                "SSC পরীক্ষায় সর্বোচ্চ অনুমোদিত শ্রুতিলিপিকার যোগ্যতা ক্লাস ৮ (Annex-1 অনুযায়ী)। অতিরিক্ত সময়: প্রতি ঘণ্টায় ১৫ মিনিট, সর্বনিম্ন ১০ মিনিট।",
                "SSC annex specifies maximum scribe qualification as Class 8. Extra time: 15 min/hr, minimum 10 min."
        ));
        eligibilityRuleRepository.save(new EligibilityRule(
                pv, "JSC", 6, 15, 10, 2, 7, "DEMO_POLICY",
                "JSC/সমমান পরীক্ষার জন্য ডেমো কনফিগারেশন: সর্বোচ্চ ক্লাস ৬ (অফিসিয়াল অনুমোদন সাপেক্ষে)।",
                "Demo configuration for JSC: max Class 6 pending official board verification."
        ));
        eligibilityRuleRepository.save(new EligibilityRule(
                pv, "HSC", 10, 15, 10, 2, 7, "DEMO_POLICY",
                "HSC পরীক্ষার জন্য কনফিগারযোগ্য ডেমো নিয়ম: সর্বোচ্চ ক্লাস ১০ (কর্তৃপক্ষের যাচাই সাপেক্ষে)।",
                "Configurable demo rule for HSC: max Class 10 pending authority verification."
        ));
        eligibilityRuleRepository.save(new EligibilityRule(
                pv, "UNIVERSITY", null, 15, 10, 2, 7, "DEMO_POLICY",
                "বিশ্ববিদ্যালয় পরীক্ষার জন্য নির্দিষ্ট গ্রেড ম্যাপ নেই — কর্তৃপক্ষের যাচাই প্রয়োজন (NEEDS_AUTHORITY_REVIEW)।",
                "University exams require institutional authority review instead of a fixed school grade."
        ));
        return pv;
    }

    /** Creates a demo user (and preferences) only if that email is absent. */
    private User seedDemoUser(String fullName, String email, String encodedPassword,
                              String phone, UserRole role) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User user = userRepository.save(new User(fullName, email, encodedPassword, phone, role, true, true));
            preferenceRepository.save(new UserPreference(user.getId()));
            return user;
        });
    }

    /** Count-guarded synthetic stories, centres and notices. */
    private void seedDirectoryContent() {
        // 6. Seed 4 illustrative synthetic success stories (homepage shows 3 + "See more")
        if (successStoryRepository.count() == 0) {
            successStoryRepository.save(new SuccessStory(
                    "SS", "SSC Examinee",
                    "Working with a symbol-familiar scribe for Mathematics let me finish the exam with calm confidence.",
                    "Visually impaired examinee • Mirpur", "FOREST", true, true, 1));
            successStoryRepository.save(new SuccessStory(
                    "VS", "Volunteer Scribe",
                    "I volunteered across three exams; the structured certificate adds verified community service proof to my profile.",
                    "Class 8 volunteer • Uttara", "MINT", true, true, 2));
            successStoryRepository.save(new SuccessStory(
                    "BP", "Backup Shield",
                    "When the primary scribe fell ill on exam morning, the pre-approved backup stepped in seamlessly.",
                    "Continuity workflow • Dhaka", "MARIGOLD", true, true, 3));
            successStoryRepository.save(new SuccessStory(
                    "EA", "Exam Authority",
                    "Blind review and deterministic extra-time math cut manual paperwork and kept every approval auditable.",
                    "Centre review workflow • Dhaka Board", "FOREST", true, true, 4));
        }

        // 7. Seed accessible exam centres and published notices (live DB-backed for all roles)
        if (examCentreRepository.count() == 0) {
            examCentreRepository.save(new ExamCentre(
                    "Mirpur Govt High School Centre", "Mirpur, Dhaka", 24, true, false, true, true, true));
            examCentreRepository.save(new ExamCentre(
                    "Uttara Model College Centre", "Uttara, Dhaka", 30, true, true, false, true, true));
            examCentreRepository.save(new ExamCentre(
                    "Dhanmondi Girls School Centre", "Dhanmondi, Dhaka", 18, false, true, true, false, true));
        }

        if (examNoticeRepository.count() == 0) {
            examNoticeRepository.save(new ExamNotice(
                    "SSC Scribe Reporting & Orientation",
                    "Primary and backup scribes must report to the assigned exam centre at least 45 minutes before exam start with guardian consent confirmation.",
                    "SSC", true));
            examNoticeRepository.save(new ExamNotice(
                    "Extra Time Calculation Guideline (2025.1-BD)",
                    "Eligible examinees receive 15 minutes of extra time per exam hour, proportional under 1 hour, with a minimum of 10 minutes.",
                    "ALL", true));
            examNoticeRepository.save(new ExamNotice(
                    "HSC Centre Accessibility Update",
                    "Large-print question sheets and quiet ground-floor rooms must be requested at least 7 days prior to the examination date.",
                    "HSC", true));
        }
    }
}
