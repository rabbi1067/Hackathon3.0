package bd.shrutisathi.common.seed;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.policies.EligibilityRule;
import bd.shrutisathi.policies.EligibilityRuleRepository;
import bd.shrutisathi.policies.PolicyVersion;
import bd.shrutisathi.policies.PolicyVersionRepository;
import bd.shrutisathi.readiness.ReadinessTrackerService;
import bd.shrutisathi.safeguarding.GuardianConsentService;
import bd.shrutisathi.scribes.ScribeProfile;
import bd.shrutisathi.scribes.ScribeProfileRepository;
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
    private final GuardianConsentService guardianConsentService;
    private final AuditService auditService;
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
                          GuardianConsentService guardianConsentService,
                          AuditService auditService,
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
        this.guardianConsentService = guardianConsentService;
        this.auditService = auditService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!demoMode || userRepository.count() > 0) {
            return;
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

        // 2. Seed synthetic demo users (NO real PII)
        String demoPw = passwordEncoder.encode("DemoPass@2026");

        User examinee = userRepository.save(new User(
                "তাসনিয়া রহমান (Demo Examinee)", "examinee@shrutisathi.demo", demoPw,
                "+88017****1001", UserRole.EXAMINEE, true, true));
        User scribe1 = userRepository.save(new User(
                "রাফি আহমেদ — ক্লাস ৮ (Demo Scribe)", "scribe@shrutisathi.demo", demoPw,
                "+88018****2001", UserRole.SCRIBE, true, true));
        User scribe2 = userRepository.save(new User(
                "মিম আক্তার — ক্লাস ৮ (Backup Scribe)", "scribe2@shrutisathi.demo", demoPw,
                "+88018****2002", UserRole.SCRIBE, true, true));
        User scribe3 = userRepository.save(new User(
                "তানভীর হাসান — ক্লাস ৯ (Ineligible for SSC)", "scribe3@shrutisathi.demo", demoPw,
                "+88018****2003", UserRole.SCRIBE, true, true));
        User authority = userRepository.save(new User(
                "ড. নাসরিন সুলতানা (Exam Authority)", "authority@shrutisathi.demo", demoPw,
                "+88019****3001", UserRole.AUTHORITY, true, true));
        User admin = userRepository.save(new User(
                "সিস্টেম অ্যাডমিন (Demo Admin)", "admin@shrutisathi.demo", demoPw,
                "+88019****4001", UserRole.ADMIN, true, true));

        for (User u : new User[]{examinee, scribe1, scribe2, scribe3, authority, admin}) {
            preferenceRepository.save(new UserPreference(u.getId()));
        }

        // 3. Seed scribe profiles (synthetic)
        scribeProfileRepository.save(new ScribeProfile(
                scribe1, "CLASS_8", 8, "Dhaka Ideal School (Demo)",
                "Bangla, English", "General Mathematics, Bangla, English, Science",
                "Mirpur, Dhaka", LocalDate.of(2012, 5, 14),
                "কামাল আহমেদ (Guardian Demo)", "+88017****9101",
                "Available mornings (09:00–14:00)", 94, 4, "VERIFIED"));

        scribeProfileRepository.save(new ScribeProfile(
                scribe2, "CLASS_8", 8, "Uttara Model High School (Demo)",
                "Bangla, English", "General Mathematics, Bangladesh & Global Studies, English",
                "Mirpur, Dhaka", LocalDate.of(2012, 8, 22),
                "সালমা বেগম (Guardian Demo)", "+88017****9102",
                "Available full day on exam dates", 91, 3, "VERIFIED"));

        // Deliberately Class 9 so judges can see SSC policy rejection in live UI!
        scribeProfileRepository.save(new ScribeProfile(
                scribe3, "CLASS_9", 9, "Dhanmondi Govt Boys School (Demo)",
                "Bangla, English", "General Mathematics, Physics, ICT",
                "Mirpur, Dhaka", LocalDate.of(2010, 3, 10),
                "জাহাঙ্গীর হাসান (Guardian Demo)", "+88017****9103",
                "Available mornings", 88, 2, "VERIFIED"));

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

        // Primary match (accepted, safeguarding consent pending)
        ScribeMatch primary = new ScribeMatch();
        primary.setRequest(demoReq);
        primary.setScribe(scribe1);
        primary.setSlotType("PRIMARY");
        primary.setStatus("ACCEPTED");
        primary.setMatchScore(94);
        primary.setMatchExplanation("Schedule clear (+35) • Same area: Mirpur, Dhaka (+25) • Language: Bangla (+15) • Subject match (+10) • Reliability (+9)");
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
        backup.setMatchScore(89);
        backup.setMatchExplanation("Schedule clear (+35) • Same area: Mirpur, Dhaka (+25) • Language: Bangla (+15) • Reliability (+14)");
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

        // Additional synthetic requests so Overview, Reports charts & filters are rich and realistic
        ExaminationRequest reqApproved = new ExaminationRequest();
        reqApproved.setExaminee(examinee);
        reqApproved.setPolicyVersion(pv);
        reqApproved.setExamLevel("HSC");
        reqApproved.setExamName("HSC Model Test 2026 (DEMO)");
        reqApproved.setSubject("Physics 1st Paper");
        reqApproved.setExamStartsAt(Instant.now().plus(Duration.ofDays(14)));
        reqApproved.setDurationMinutes(180);
        reqApproved.setExtraTimeMinutes(45);
        reqApproved.setCentreName("Dhaka College Centre (Demo)");
        reqApproved.setLocationArea("Dhanmondi, Dhaka");
        reqApproved.setPreferredLanguage("Bangla");
        reqApproved.setRequiredAccommodations("Quiet room, Class 10 scribe");
        reqApproved.setNotes("Approved synthetic sample for analytics.");
        reqApproved.setStatus("APPROVED");
        reqApproved.setPolicyOutcome("ELIGIBLE");
        reqApproved.setPolicyReasonBn("HSC ডেমো নীতিমালায় যোগ্য — ১৮০ মি. পরীক্ষায় ৪৫ মি. অতিরিক্ত সময়।");
        reqApproved.setPolicyReasonEn("Eligible under HSC demo policy — 45 extra minutes for 180-minute exam.");
        reqApproved.setCentreNotified(true);
        reqApproved = requestRepository.save(reqApproved);
        readinessTrackerService.initializeTasks(reqApproved);

        ExaminationRequest reqMatching = new ExaminationRequest();
        reqMatching.setExaminee(examinee);
        reqMatching.setPolicyVersion(pv);
        reqMatching.setExamLevel("SSC");
        reqMatching.setExamName("SSC Pre-Test 2026 (DEMO)");
        reqMatching.setSubject("Bangla 1st Paper");
        reqMatching.setExamStartsAt(Instant.now().plus(Duration.ofDays(18)));
        reqMatching.setDurationMinutes(150);
        reqMatching.setExtraTimeMinutes(38);
        reqMatching.setCentreName("Uttara High School Centre (Demo)");
        reqMatching.setLocationArea("Uttara, Dhaka");
        reqMatching.setPreferredLanguage("Bangla");
        reqMatching.setRequiredAccommodations("Large-print question paper");
        reqMatching.setNotes("Matching stage synthetic sample.");
        reqMatching.setStatus("MATCHING");
        reqMatching.setPolicyOutcome("ELIGIBLE");
        reqMatching.setPolicyReasonBn("SSC নীতিমালায় যোগ্য — ১৫০ মি. পরীক্ষায় ৩৮ মি. অতিরিক্ত সময়।");
        reqMatching.setPolicyReasonEn("Eligible under SSC policy — 38 extra minutes for 150-minute exam.");
        reqMatching = requestRepository.save(reqMatching);
        readinessTrackerService.initializeTasks(reqMatching);

        ExaminationRequest reqSubmitted = new ExaminationRequest();
        reqSubmitted.setExaminee(examinee);
        reqSubmitted.setPolicyVersion(pv);
        reqSubmitted.setExamLevel("JSC");
        reqSubmitted.setExamName("JSC Preparation Exam 2026 (DEMO)");
        reqSubmitted.setSubject("General Science");
        reqSubmitted.setExamStartsAt(Instant.now().plus(Duration.ofDays(21)));
        reqSubmitted.setDurationMinutes(120);
        reqSubmitted.setExtraTimeMinutes(30);
        reqSubmitted.setCentreName("Motijheel Ideal Centre (Demo)");
        reqSubmitted.setLocationArea("Motijheel, Dhaka");
        reqSubmitted.setPreferredLanguage("Bangla");
        reqSubmitted.setRequiredAccommodations("Extra seating space");
        reqSubmitted.setNotes("Newly submitted synthetic sample.");
        reqSubmitted.setStatus("SUBMITTED");
        reqSubmitted.setPolicyOutcome("ELIGIBLE");
        reqSubmitted.setPolicyReasonBn("JSC ডেমো নীতিমালায় যোগ্য — ১২০ মি. পরীক্ষায় ৩০ মি. অতিরিক্ত সময়।");
        reqSubmitted.setPolicyReasonEn("Eligible under JSC demo policy — 30 extra minutes for 120-minute exam.");
        reqSubmitted = requestRepository.save(reqSubmitted);
        readinessTrackerService.initializeTasks(reqSubmitted);

        auditService.record(admin, "DEMO_DATA_SEEDED", "System", demoReq.getId().toString(),
                "Seeded 6 synthetic users, policy 2025.1-BD, Class 8/9 scribes, and 4 showcase exam requests");
    }
}
