package bd.shrutisathi.matching;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.policies.EligibilityPolicyService;
import bd.shrutisathi.policies.PolicyEvaluationResult;
import bd.shrutisathi.readiness.ReadinessTrackerService;
import bd.shrutisathi.safeguarding.GuardianConsentService;
import bd.shrutisathi.scribes.ScribeProfile;
import bd.shrutisathi.scribes.ScribeProfileRepository;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.*;

@Service
public class ScribeMatchingService {

    private final ScribeProfileRepository scribeProfileRepository;
    private final ScribeMatchRepository scribeMatchRepository;
    private final ExaminationRequestRepository requestRepository;
    private final UserRepository userRepository;
    private final EligibilityPolicyService policyService;
    private final ReadinessTrackerService readinessTrackerService;
    private final GuardianConsentService guardianConsentService;
    private final AuditService auditService;

    public ScribeMatchingService(ScribeProfileRepository scribeProfileRepository,
                                 ScribeMatchRepository scribeMatchRepository,
                                 ExaminationRequestRepository requestRepository,
                                 UserRepository userRepository,
                                 EligibilityPolicyService policyService,
                                 ReadinessTrackerService readinessTrackerService,
                                 GuardianConsentService guardianConsentService,
                                 AuditService auditService) {
        this.scribeProfileRepository = scribeProfileRepository;
        this.scribeMatchRepository = scribeMatchRepository;
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.policyService = policyService;
        this.readinessTrackerService = readinessTrackerService;
        this.guardianConsentService = guardianConsentService;
        this.auditService = auditService;
    }

    public List<Map<String, Object>> findCandidates(ExaminationRequest request) {
        Instant windowStart = request.getExamStartsAt();
        Instant windowEnd = windowStart.plus(Duration.ofMinutes(request.getDurationMinutes() + request.getExtraTimeMinutes()));
        var examDate = windowStart.atZone(java.time.ZoneId.of("Asia/Dhaka")).toLocalDate();

        List<Map<String, Object>> results = new ArrayList<>();
        for (ScribeProfile sp : scribeProfileRepository.findByActiveTrue()) {
            PolicyEvaluationResult policyEval = policyService.evaluateCandidate(
                    request.getPolicyVersion(), request.getExamLevel(), sp.getGradeLevel(), request.getDurationMinutes());

            List<ScribeMatch> conflicts = scribeMatchRepository.findConflictingAssignments(
                    sp.getUser().getId(), windowStart, windowEnd);
            boolean hasConflict = !conflicts.isEmpty();
            boolean verified = "VERIFIED".equalsIgnoreCase(sp.getVerificationStatus());
            boolean languageFit = languageMatches(sp.getLanguages(), request.getPreferredLanguage());
            boolean areaFit = isSameArea(sp.getServiceArea(), request.getLocationArea());
            boolean nearbyFit = !areaFit && isNearbyArea(sp.getServiceArea(), request.getLocationArea());
            String subjectSafe = request.getSubject() != null ? request.getSubject().toLowerCase(Locale.ROOT) : "";
            String scribeSubjectsSafe = sp.getSubjects() != null ? sp.getSubjects().toLowerCase(Locale.ROOT) : "";
            boolean subjectFit = !subjectSafe.isBlank() && scribeSubjectsSafe.contains(subjectSafe);

            List<String> hardFilterFailures = new ArrayList<>();
            if (!sp.covers(windowStart, windowEnd)) hardFilterFailures.add("Outside scribe availability");
            if (!verified) hardFilterFailures.add("Profile verification pending");
            if ("REJECTED".equals(policyEval.outcome())) hardFilterFailures.add(policyEval.explanationEn());
            if (hasConflict) hardFilterFailures.add("Schedule conflict with an overlapping invitation or assignment");

            boolean eligible = hardFilterFailures.isEmpty() && !"REJECTED".equals(policyEval.outcome());

            // Normalized 0–100 deterministic soft-ranking point budget (max = 100):
            // Schedule clear (25) + Area (20) + Language (15) + Subject (10) + Symbols (5)
            // + Writing speed (verified max 10, self-declared max 5) + Urgency (5) + Reliability (10).
            // Hard policy/conflict filters above are never bypassed by soft points.
            int score = 0;
            List<String> scoreReasons = new ArrayList<>();
            if (eligible) {
                score += 25;
                scoreReasons.add("Schedule clear (+25)");
                if (areaFit) {
                    score += 20;
                    scoreReasons.add("Same service area: " + sp.getServiceArea() + " (+20)");
                } else if (nearbyFit) {
                    score += 10;
                    scoreReasons.add("Nearby area: " + sp.getServiceArea() + " (+10)");
                } else {
                    scoreReasons.add("Different area: " + sp.getServiceArea() + " (no nearby points, +0)");
                }
                if ("NEEDS_AUTHORITY_REVIEW".equals(policyEval.outcome())) {
                    // Explicit: nomination is allowed, but authority must verify
                    // eligibility before approval (see nominate()).
                    scoreReasons.add("Policy NEEDS_AUTHORITY_REVIEW: authority verification required before approval (+0)");
                }
                if (languageFit) {
                    score += 15;
                    scoreReasons.add("Language match: " + request.getPreferredLanguage() + " (+15)");
                }
                if (subjectFit) {
                    score += 10;
                    scoreReasons.add("Subject familiarity (+10)");
                }
                // Subject-symbol familiarity + dictation speed compatibility (verified outweighs self-declared).
                boolean symbolSubject = subjectSafe.contains("math") || subjectSafe.contains("physics")
                        || subjectSafe.contains("chemistry") || subjectSafe.contains("arabic")
                        || subjectSafe.contains("গণিত") || subjectSafe.contains("পদার্থ");
                if (symbolSubject && !subjectSafe.isBlank() && sp.getSymbolFamiliarity() != null
                        && sp.getSymbolFamiliarity().toLowerCase(Locale.ROOT).contains(subjectSafe)) {
                    score += 5;
                    scoreReasons.add("Subject-symbol familiarity (+5)");
                }
                if (sp.getWritingSpeedWpm() != null && sp.getWritingSpeedWpm() > 0) {
                    int speedPts = sp.isSpeedVerified()
                            ? (sp.getWritingSpeedWpm() >= 30 ? 10 : sp.getWritingSpeedWpm() >= 24 ? 6 : 3)
                            : (sp.getWritingSpeedWpm() >= 30 ? 5 : sp.getWritingSpeedWpm() >= 24 ? 3 : 2);
                    score += speedPts;
                    scoreReasons.add("Writing speed " + sp.getWritingSpeedWpm() + " WPM ("
                            + (sp.isSpeedVerified() ? "practice-verified" : "self-declared") + ") (+" + speedPts + ")");
                }
                // Equity boost: exam within 3 days gets a capped, explained priority nudge.
                long daysToExam = Duration.between(Instant.now(), windowStart).toDays();
                if (daysToExam >= 0 && daysToExam <= 3) {
                    score += 5;
                    scoreReasons.add("Urgency equity boost, exam within 3 days (+5)");
                }
                int reliabilityPts = Math.min(10, Math.max(0, (int) Math.round(sp.getReliabilityScore() * 0.10)));
                score += reliabilityPts;
                scoreReasons.add("Platform reliability history (+" + reliabilityPts + ")");
            }

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("scribeUserId", sp.getUser().getId());
            item.put("fullName", sp.getUser().getFullName());
            item.put("academicLevel", sp.getAcademicLevel());
            item.put("gradeLevel", sp.getGradeLevel());
            item.put("institution", sp.getInstitution());
            item.put("languages", sp.getLanguages());
            item.put("subjects", sp.getSubjects());
            item.put("serviceArea", sp.getServiceArea());
            item.put("availabilitySummary", sp.getAvailabilitySummary());
            item.put("verificationStatus", sp.getVerificationStatus());
            item.put("completedExams", sp.getCompletedExams());
            item.put("reliabilityScore", sp.getReliabilityScore());
            item.put("writingSpeedWpm", sp.getWritingSpeedWpm());
            item.put("speedVerified", sp.isSpeedVerified());
            item.put("symbolFamiliarity", sp.getSymbolFamiliarity());
            item.put("under18", sp.isUnder18At(examDate));
            item.put("eligible", eligible);
            item.put("policyOutcome", policyEval.outcome());
            item.put("policyReasonCode", policyEval.reasonCode());
            item.put("policyVersion", policyEval.policyVersion());
            item.put("policyExplanationBn", policyEval.explanationBn());
            item.put("policyExplanationEn", policyEval.explanationEn());
            item.put("hardFilterFailures", hardFilterFailures);
            item.put("matchScore", score);
            item.put("maxPossibleScore", 100);
            item.put("scoreUnit", "POINTS_OUT_OF_100");
            item.put("scoreExplanation", eligible ? String.join(" • ", scoreReasons) : String.join(" • ", hardFilterFailures));
            results.add(item);
        }

        results.sort(Comparator
                .comparing((Map<String, Object> m) -> !(Boolean) m.get("eligible"))
                .thenComparing((Map<String, Object> m) -> -(Integer) m.get("matchScore"))
                .thenComparing((Map<String, Object> m) -> -(Integer) m.get("reliabilityScore"))
                .thenComparing(m -> String.valueOf(m.get("scribeUserId"))));
        return results;
    }

    @Transactional
    public ScribeMatch nominate(UUID requestId, UUID scribeUserId, String slotType, String chaperoneName, User actor) {
        ExaminationRequest req = requestRepository.lockRequest(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Examination request not found."));

        if (!req.getExaminee().getId().equals(actor.getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Examination request not found.");
        }

        String normalizedSlot = slotType == null ? "PRIMARY" : slotType.toUpperCase();
        if (!"PRIMARY".equals(normalizedSlot) && !"BACKUP".equals(normalizedSlot)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SLOT", "Slot type must be PRIMARY or BACKUP.");
        }

        List<ScribeMatch> existing = scribeMatchRepository.findByRequestIdOrderBySlotTypeAsc(requestId);
        if (existing.stream().anyMatch(m -> normalizedSlot.equals(m.getSlotType())
                && !Set.of("REJECTED", "WITHDRAWN").contains(m.getStatus()))) {
            throw new ApiException(HttpStatus.CONFLICT, "SLOT_FILLED", "This slot already has a scribe.");
        }
        long activeCount = existing.stream().filter(m -> !"WITHDRAWN".equals(m.getStatus()) && !"REJECTED".equals(m.getStatus())).count();
        if (activeCount >= 2 && existing.stream().noneMatch(m -> m.getScribe().getId().equals(scribeUserId))) {
            throw new ApiException(HttpStatus.CONFLICT, "MAX_NOMINATIONS_REACHED",
                    "Active policy allows up to 2 distinct nominations (1 primary + 1 backup).");
        }
        if (existing.stream().anyMatch(m -> m.getScribe().getId().equals(scribeUserId))) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_SCRIBE", "This scribe is already nominated for this request.");
        }

        scribeProfileRepository.lockProfile(scribeUserId);
        User scribeUser = userRepository.findById(scribeUserId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SCRIBE_NOT_FOUND", "Scribe not found."));
        ScribeProfile profile = scribeProfileRepository.findByUserId(scribeUserId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SCRIBE_PROFILE_MISSING", "Scribe profile not found."));

        PolicyEvaluationResult eval = policyService.evaluateCandidate(
                req.getPolicyVersion(), req.getExamLevel(), profile.getGradeLevel(), req.getDurationMinutes());
        if ("REJECTED".equals(eval.outcome())) {
            // Hard policy guard, e.g. a Class 9 scribe can never be nominated for SSC
            // (max Class 8). Checked here, not only filtered in findCandidates, so a
            // direct API call cannot bypass it.
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, eval.reasonCode(), eval.explanationEn());
        }
        // NEEDS_AUTHORITY_REVIEW (UNIVERSITY / unmapped level): nomination is allowed
        // so coordination can proceed, but it is flagged in the match explanation and
        // audit trail, and the authority approve/reject step remains the decision.
        boolean needsAuthorityReview = "NEEDS_AUTHORITY_REVIEW".equals(eval.outcome());

        Instant windowStart = req.getExamStartsAt();
        Instant windowEnd = windowStart.plus(Duration.ofMinutes(req.getDurationMinutes() + req.getExtraTimeMinutes()));
        if (!scribeMatchRepository.findConflictingAssignments(scribeUserId, windowStart, windowEnd).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "TIME_CONFLICT", "This scribe already has a confirmed overlapping exam.");
        }

        var candidate = findCandidates(req).stream()
                .filter(c -> scribeUserId.equals(c.get("scribeUserId")) && Boolean.TRUE.equals(c.get("eligible")))
                .findFirst().orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "UNAVAILABLE", "Scribe unavailable or unverified."));
        ScribeMatch match = new ScribeMatch();
        match.setRequest(req);
        match.setScribe(scribeUser);
        match.setSlotType(normalizedSlot);
        match.setStatus("NOMINATED");
        match.setMatchScore((Integer) candidate.get("matchScore"));
        match.setMatchExplanation((String) candidate.get("scoreExplanation"));
        match.setChaperoneName(chaperoneName != null && !chaperoneName.isBlank() ? chaperoneName.trim() : "Assigned Adult Supervisor (Demo)");
        boolean under18 = profile.isUnder18At(windowStart.atZone(java.time.ZoneId.of("Asia/Dhaka")).toLocalDate());
        match.setSafeguardingRequired(under18);
        match.setSafeguardingCleared(!under18);
        match.setExamWindowStart(windowStart);
        match.setExamWindowEnd(windowEnd);
        match = scribeMatchRepository.save(match);

        if (under18) {
            guardianConsentService.createConsentLink(match);
        } else if ("PRIMARY".equals(normalizedSlot)) {
            // Only an adult PRIMARY scribe satisfies the request-level GUARDIAN_CONSENT step.
            // Nominating an adult BACKUP must NEVER clear a pending minor PRIMARY's consent.
            readinessTrackerService.markCompleted(requestId, "GUARDIAN_CONSENT", "Not required (adult primary scribe)");
        }

        readinessTrackerService.markCompleted(requestId, "PRIMARY".equals(normalizedSlot) ? "PRIMARY_MATCH" : "BACKUP_MATCH",
                normalizedSlot + " nominated: " + scribeUser.getFullName());
        if ("PRIMARY".equals(normalizedSlot)) req.setStatus("MATCHING");
        requestRepository.save(req);

        auditService.record(actor, "SCRIBE_NOMINATED", "ScribeMatch", match.getId().toString(),
                "Nominated " + normalizedSlot + " scribe for request " + requestId + " (policy " + eval.policyVersion()
                        + ", outcome " + eval.outcome() + (needsAuthorityReview ? ", authority verification required" : "") + ")");
        return match;
    }

    @Transactional
    public ScribeMatch acceptMatch(UUID matchId, User actor) {
        ScribeMatch match = scribeMatchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found."));

        if (!match.getScribe().getId().equals(actor.getId()) || !actor.getRole().name().equals("SCRIBE")) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only the nominated scribe can accept this invitation.");
        }

        if (!"NOMINATED".equals(match.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "NOT_PENDING", "Invitation is no longer pending.");
        }
        var profile = scribeProfileRepository.lockProfile(actor.getId()).orElseThrow();
        if (!profile.isActive() || !"VERIFIED".equals(profile.getVerificationStatus())
                || !profile.covers(match.getExamWindowStart(), match.getExamWindowEnd())) {
            throw new ApiException(HttpStatus.CONFLICT, "UNAVAILABLE", "Check availability and verification.");
        }
        List<ScribeMatch> conflicts = scribeMatchRepository.findConflictingAssignments(
                match.getScribe().getId(), match.getExamWindowStart(), match.getExamWindowEnd());
        boolean hasOtherConflict = conflicts.stream().anyMatch(c -> !c.getId().equals(matchId));
        if (hasOtherConflict) {
            throw new ApiException(HttpStatus.CONFLICT, "TIME_CONFLICT", "Schedule conflict with another confirmed assignment.");
        }

        match.setStatus("ACCEPTED");
        match = scribeMatchRepository.save(match);
        if ("PRIMARY".equals(match.getSlotType())) readinessTrackerService.markCompleted(match.getRequest().getId(), "SCRIBE_ACCEPTANCE",
                match.getScribe().getFullName() + " accepted (" + match.getSlotType() + ")");

        auditService.record(actor, "SCRIBE_ACCEPTED", "ScribeMatch", match.getId().toString(),
                "Scribe accepted " + match.getSlotType() + " assignment");
        return match;
    }

    /**
     * Atomic withdrawal & automatic backup promotion.
     */
    @Transactional
    public Map<String, Object> withdrawAndPromote(UUID matchId, String reason, User actor) {
        ScribeMatch match = scribeMatchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found."));

        if (actor.getRole().name().equals("SCRIBE") && !match.getScribe().getId().equals(actor.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You can only withdraw your own assignment.");
        }
        if (actor.getRole().name().equals("EXAMINEE") && !match.getRequest().getExaminee().getId().equals(actor.getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found.");
        }

        if (Set.of("WITHDRAWN","REJECTED").contains(match.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "INACTIVE", "Assignment is already closed.");
        }
        return closeAssignment(match,reason,actor,false);
    }

    @Transactional
    public void reject(ScribeMatch match, String reason, User authority) {
        closeAssignment(match, reason, authority, true);
    }

    private Map<String,Object> closeAssignment(ScribeMatch match, String reason, User actor, boolean rejected) {
        UUID matchId = match.getId();
        String previousSlot = match.getSlotType();
        match.setStatus(rejected ? "REJECTED" : "WITHDRAWN");
        match.setAuthorityReason(reason != null && !reason.isBlank() ? reason : "Withdrawn before exam");
        scribeMatchRepository.saveAndFlush(match);

        auditService.record(actor, rejected ? "NOMINATION_CLOSED" : "SCRIBE_WITHDRAWN", "ScribeMatch", match.getId().toString(),
                previousSlot + " assignment closed. Reason: " + match.getAuthorityReason());

        ScribeMatch promoted = null;
        UUID requestId = match.getRequest().getId();
        readinessTrackerService.reopen(requestId, "BACKUP_MATCH");
        if ("PRIMARY".equals(previousSlot)) {
            readinessTrackerService.reopen(requestId, "PRIMARY_MATCH","SCRIBE_ACCEPTANCE","GUARDIAN_CONSENT",
                    "CENTRE_NOTIFICATION","AUTHORITY_DECISION","PRACTICE_MEETING","APPLICATION_DRAFT");
            match.getRequest().setStatus("MATCHING");
            match.getRequest().setCentreNotified(false);
            match.getRequest().setCentreNotifiedAt(null);
            List<ScribeMatch> siblings = scribeMatchRepository.findByRequestIdOrderBySlotTypeAsc(match.getRequest().getId());
            Optional<ScribeMatch> backupOpt = siblings.stream()
                    .filter(s -> "BACKUP".equals(s.getSlotType()) && !s.getId().equals(matchId))
                    .filter(s -> Set.of("NOMINATED", "ACCEPTED", "APPROVED").contains(s.getStatus()))
                    .findFirst();

            if (backupOpt.isPresent()) {
                ScribeMatch backup = backupOpt.get();
                List<ScribeMatch> conflicts = scribeMatchRepository.findConflictingAssignments(
                        backup.getScribe().getId(), backup.getExamWindowStart(), backup.getExamWindowEnd());
                boolean free = conflicts.stream().allMatch(c -> c.getId().equals(backup.getId()));
                if (free) {
                    backup.setSlotType("PRIMARY");
                    if ("APPROVED".equals(backup.getStatus())) match.getRequest().setStatus("APPROVED");
                    if (!"NOMINATED".equals(backup.getStatus()))
                        readinessTrackerService.markCompleted(requestId,"SCRIBE_ACCEPTANCE","Backup accepted");
                    if (!backup.isSafeguardingRequired() || backup.isSafeguardingCleared())
                        readinessTrackerService.markCompleted(requestId,"GUARDIAN_CONSENT","Backup cleared");
                    if ("APPROVED".equals(backup.getStatus()))
                        readinessTrackerService.markCompleted(requestId,"AUTHORITY_DECISION","Backup approved");
                    // Preserve acceptance and approval state when changing slots.
                    promoted = scribeMatchRepository.save(backup);
                    readinessTrackerService.markCompleted(match.getRequest().getId(), "PRIMARY_MATCH",
                            "Backup promoted atomically: " + promoted.getScribe().getFullName());
                    auditService.record(actor, "BACKUP_PROMOTED_TO_PRIMARY", "ScribeMatch", promoted.getId().toString(),
                            "Promoted backup scribe " + promoted.getScribe().getFullName() + " to PRIMARY after assignment closed");
                }
            } else {
                readinessTrackerService.markAtRisk(match.getRequest().getId(), "PRIMARY_MATCH",
                        "Primary withdrew; no backup available. Use SOS link.");
            }
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("withdrawnMatchId", match.getId());
        resp.put("previousSlot", previousSlot);
        resp.put("backupPromoted", promoted != null);
        if (promoted != null) {
            resp.put("promotedMatchId", promoted.getId());
            resp.put("promotedScribeName", promoted.getScribe().getFullName());
        }
        return resp;
    }

    // --- Language / area scoring helpers (package-private for unit tests) ---

    private static final Map<String, String> LANGUAGE_ALIASES = Map.of(
            "bn", "bangla", "bengali", "bangla", "বাংলা", "bangla",
            "en", "english", "ইংরেজি", "english",
            "ar", "arabic", "আরবি", "arabic");

    /**
     * Exact-token language match: both sides are split on comma/semicolon/slash,
     * trimmed, lower-cased and alias-normalised (bn/bengali -> bangla, en -> english).
     * Substrings never match, so preferred "a" does not match "Bangla, English".
     */
    static boolean languageMatches(String scribeLanguages, String preferredLanguage) {
        Set<String> scribeTokens = languageTokens(scribeLanguages);
        if (scribeTokens.isEmpty()) return false;
        return languageTokens(preferredLanguage).stream().anyMatch(scribeTokens::contains);
    }

    private static Set<String> languageTokens(String raw) {
        Set<String> tokens = new HashSet<>();
        if (raw == null) return tokens;
        for (String part : raw.split("[,;/|]")) {
            String token = part.trim().toLowerCase(Locale.ROOT);
            if (!token.isEmpty()) tokens.add(LANGUAGE_ALIASES.getOrDefault(token, token));
        }
        return tokens;
    }

    /**
     * Explicit Dhaka neighbourhood adjacency (undirected). Seed data uses
     * "<Area>, Dhaka" (e.g. "Mirpur, Dhaka"); only pairs listed here earn nearby
     * points. Anything unlisted (e.g. Mirpur vs Uttara) is a different area: +0.
     */
    private static final Map<String, Set<String>> NEARBY_AREAS = buildNearbyAreas();

    private static Map<String, Set<String>> buildNearbyAreas() {
        Map<String, Set<String>> map = new HashMap<>();
        String[][] pairs = {
                {"mirpur", "pallabi"}, {"mirpur", "kafrul"}, {"mirpur", "shyamoli"},
                {"pallabi", "kafrul"},
                {"uttara", "khilkhet"}, {"uttara", "tongi"}, {"khilkhet", "bashundhara"},
                {"bashundhara", "badda"}, {"gulshan", "banani"}, {"gulshan", "badda"},
                {"gulshan", "baridhara"}, {"banani", "mohakhali"}, {"banani", "cantonment"},
                {"mohakhali", "tejgaon"}, {"tejgaon", "farmgate"}, {"farmgate", "karwan bazar"},
                {"badda", "rampura"}, {"rampura", "khilgaon"}, {"khilgaon", "malibagh"},
                {"malibagh", "moghbazar"}, {"moghbazar", "tejgaon"},
                {"dhanmondi", "mohammadpur"}, {"dhanmondi", "hazaribagh"},
                {"dhanmondi", "kalabagan"}, {"mohammadpur", "adabor"},
                {"adabor", "shyamoli"}, {"shyamoli", "kafrul"},
                {"motijheel", "gulistan"}, {"gulistan", "shahbagh"},
                {"jatrabari", "demra"}, {"jatrabari", "sayedabad"},
                {"lalbagh", "hazaribagh"}, {"lalbagh", "chawkbazar"},
        };
        for (String[] pair : pairs) {
            map.computeIfAbsent(pair[0], k -> new HashSet<>()).add(pair[1]);
            map.computeIfAbsent(pair[1], k -> new HashSet<>()).add(pair[0]);
        }
        return Map.copyOf(map);
    }

    /** Same neighbourhood and compatible city ("Mirpur, Dhaka" vs " mirpur , dhaka "). */
    static boolean isSameArea(String serviceArea, String locationArea) {
        String[] a = areaParts(serviceArea);
        String[] b = areaParts(locationArea);
        return a != null && b != null && a[0].equals(b[0]) && citiesCompatible(a[1], b[1]);
    }

    /** Genuinely adjacent neighbourhoods per NEARBY_AREAS, same/unspecified city. */
    static boolean isNearbyArea(String serviceArea, String locationArea) {
        String[] a = areaParts(serviceArea);
        String[] b = areaParts(locationArea);
        if (a == null || b == null || a[0].equals(b[0]) || !citiesCompatible(a[1], b[1])) return false;
        return NEARBY_AREAS.getOrDefault(a[0], Set.of()).contains(b[0]);
    }

    /** Returns {neighbourhood, cityOrEmpty} normalised, or null when blank. */
    private static String[] areaParts(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String[] parts = raw.split(",", 2);
        String neighbourhood = normalizeArea(parts[0]);
        if (neighbourhood.isEmpty()) return null;
        String city = parts.length > 1 ? normalizeArea(parts[1]) : "";
        return new String[]{neighbourhood, city};
    }

    private static String normalizeArea(String raw) {
        return raw.trim().toLowerCase(Locale.ROOT).replaceAll("[.\\-]", " ").replaceAll("\\s+", " ").trim();
    }

    private static boolean citiesCompatible(String a, String b) {
        return a.isEmpty() || b.isEmpty() || a.equals(b);
    }
}
