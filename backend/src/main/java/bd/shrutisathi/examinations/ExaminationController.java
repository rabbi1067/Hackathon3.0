package bd.shrutisathi.examinations;

import bd.shrutisathi.audit.AuditLog;
import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.matching.ScribeMatchingService;
import bd.shrutisathi.policies.EligibilityPolicyService;
import bd.shrutisathi.policies.PolicyEvaluationResult;
import bd.shrutisathi.policies.PolicyVersion;
import bd.shrutisathi.readiness.ReadinessTask;
import bd.shrutisathi.readiness.ReadinessTrackerService;
import bd.shrutisathi.sos.SosService;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@org.springframework.transaction.annotation.Transactional
@RestController
@RequestMapping("/api/v1/examination-requests")
public class ExaminationController {

    private final ExaminationRequestRepository requestRepository;
    private final ScribeMatchRepository matchRepository;
    private final ScribeMatchingService matchingService;
    private final EligibilityPolicyService policyService;
    private final ReadinessTrackerService readinessTrackerService;
    private final SosService sosService;
    private final AuditService auditService;
    private final UserRepository userRepository;

    public ExaminationController(ExaminationRequestRepository requestRepository,
                                 ScribeMatchRepository matchRepository,
                                 ScribeMatchingService matchingService,
                                 EligibilityPolicyService policyService,
                                 ReadinessTrackerService readinessTrackerService,
                                 SosService sosService,
                                 AuditService auditService,
                                 UserRepository userRepository) {
        this.requestRepository = requestRepository;
        this.matchRepository = matchRepository;
        this.matchingService = matchingService;
        this.policyService = policyService;
        this.readinessTrackerService = readinessTrackerService;
        this.sosService = sosService;
        this.auditService = auditService;
        this.userRepository = userRepository;
    }

    public record CreateExamRequestDto(
            // Format/length only: unknown levels are not rejected here, they are
            // stored as NEEDS_AUTHORITY_REVIEW by the policy service (never ELIGIBLE).
            @NotBlank @Size(max = 40) @Pattern(regexp = "[A-Za-z0-9 _\\-]+") String examLevel,
            @NotBlank @Size(max = 160) String examName,
            @NotBlank @Size(max = 140) String subject,
            @NotNull @jakarta.validation.constraints.Future Instant examStartsAt,
            @Min(15) @Max(600) int durationMinutes,
            @NotBlank @Size(max = 200) String centreName,
            @NotBlank @Size(max = 120) String locationArea,
            @Size(max = 80) String preferredLanguage,
            @Size(max = 500) String requiredAccommodations,
            @Size(max = 1000) String notes
    ) {}

    public record NominateDto(
            @NotNull UUID scribeUserId,
            @NotBlank String slotType,
            @Size(max = 120) String chaperoneName
    ) {}

    @GetMapping
    public List<Map<String, Object>> list() {
        User actor = CurrentUserResolver.require(userRepository);
        List<ExaminationRequest> items = (actor.getRole() == UserRole.AUTHORITY || actor.getRole() == UserRole.ADMIN)
                ? requestRepository.findAllByOrderByCreatedAtDesc()
                : requestRepository.findByExamineeIdOrderByCreatedAtDesc(actor.getId());
        return items.stream().map(this::toRequestSummary).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> create(@Valid @RequestBody CreateExamRequestDto dto) {
        User actor = CurrentUserResolver.require(userRepository);
        if (actor.getRole() != UserRole.EXAMINEE && actor.getRole() != UserRole.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only examinees can create exam support requests.");
        }

        PolicyVersion pv = policyService.getActivePolicyVersion();
        String examLevel = dto.examLevel().trim().toUpperCase();
        // Single source of truth: outcome/extra time come from the policy table.
        // Unknown levels (e.g. HACKED_LEVEL) and UNIVERSITY (no fixed grade) both
        // resolve to NEEDS_AUTHORITY_REVIEW; only mapped levels are ELIGIBLE.
        PolicyEvaluationResult policyEval = policyService.evaluateRequestLevel(pv, examLevel, dto.durationMinutes());
        int extraMinutes = policyEval.extraTimeMinutes();

        ExaminationRequest req = new ExaminationRequest();
        req.setExaminee(actor);
        req.setPolicyVersion(pv);
        req.setExamLevel(examLevel);
        req.setExamName(dto.examName().trim());
        req.setSubject(dto.subject().trim());
        req.setExamStartsAt(dto.examStartsAt());
        req.setDurationMinutes(dto.durationMinutes());
        req.setExtraTimeMinutes(extraMinutes);
        req.setCentreName(dto.centreName().trim());
        req.setLocationArea(dto.locationArea().trim());
        req.setPreferredLanguage(dto.preferredLanguage() != null && !dto.preferredLanguage().isBlank() ? dto.preferredLanguage().trim() : "Bangla");
        req.setRequiredAccommodations(dto.requiredAccommodations());
        req.setNotes(dto.notes());
        req.setStatus("SUBMITTED");
        req.setPolicyOutcome(policyEval.outcome());
        String extraNoteBn = "PENDING_AUTHORITY_REVIEW".equals(policyEval.extraTimeStatus())
                ? " অতিরিক্ত সময় কর্তৃপক্ষের যাচাই সাপেক্ষে নির্ধারিত হবে।"
                : " পলিসি ভার্সন " + pv.getVersionLabel() + " অনুযায়ী অতিরিক্ত সময়: " + extraMinutes + " মিনিট"
                  + ("PROVISIONAL_ESTIMATE".equals(policyEval.extraTimeStatus()) ? " (আনুমানিক)।" : "।");
        String extraNoteEn = "PENDING_AUTHORITY_REVIEW".equals(policyEval.extraTimeStatus())
                ? " Extra time is pending authority review."
                : " Calculated " + extraMinutes + " extra minutes"
                  + ("PROVISIONAL_ESTIMATE".equals(policyEval.extraTimeStatus()) ? " (provisional estimate)" : "")
                  + " under policy " + pv.getVersionLabel() + ".";
        req.setPolicyReasonBn(policyEval.explanationBn() + extraNoteBn);
        req.setPolicyReasonEn(policyEval.explanationEn() + extraNoteEn);
        req = requestRepository.save(req);

        readinessTrackerService.initializeTasks(req);
        auditService.record(actor, "EXAM_REQUEST_CREATED", "ExaminationRequest", req.getId().toString(),
                "Created " + req.getExamLevel() + " request (" + req.getDurationMinutes() + " min -> +" + extraMinutes + " min)");

        return toRequestDetail(req);
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = findAuthorized(id, actor);
        return toRequestDetail(req);
    }

    @GetMapping("/{id}/eligible-scribes")
    public List<Map<String, Object>> eligibleScribes(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = findAuthorized(id, actor);
        List<Map<String, Object>> candidates = matchingService.findCandidates(req);
        if (actor.getRole() == UserRole.EXAMINEE) {
            // Data minimization & child safeguarding: before nomination/consent, hide minor names, schools, and age flags.
            return candidates.stream().map(raw -> {
                Map<String, Object> safe = new LinkedHashMap<>(raw);
                String uid = String.valueOf(raw.get("scribeUserId"));
                String code = uid.length() >= 4 ? uid.substring(0, 4).toUpperCase() : uid.toUpperCase();
                safe.put("fullName", "Verified Scribe #" + code);
                safe.put("institution", "Hidden until nomination");
                safe.remove("under18");
                return safe;
            }).toList();
        }
        return candidates;
    }

    @PostMapping("/{id}/matches")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> nominate(@PathVariable UUID id, @Valid @RequestBody NominateDto dto) {
        User actor = CurrentUserResolver.require(userRepository);
        ScribeMatch match = matchingService.nominate(id, dto.scribeUserId(), dto.slotType(), dto.chaperoneName(), actor);
        return toMatchDto(match);
    }

    @PostMapping("/{id}/practice")
    public Map<String, Boolean> practice(@PathVariable UUID id) {
        var actor = CurrentUserResolver.require(userRepository);
        var req = findAuthorized(id, actor);
        if (!req.getExaminee().getId().equals(actor.getId()) ||
                matchRepository.findByRequestIdOrderBySlotTypeAsc(id).stream().noneMatch(m ->
                        "PRIMARY".equals(m.getSlotType()) && java.util.Set.of("ACCEPTED","APPROVED").contains(m.getStatus())
                                && (!m.isSafeguardingRequired() || m.isSafeguardingCleared()))) {
            throw new ApiException(HttpStatus.CONFLICT,"NOT_READY","Confirm the primary scribe and consent before practice.");
        }
        readinessTrackerService.markCompleted(id, "PRACTICE_MEETING","Confirmed by examinee");
        auditService.record(actor,"PRACTICE_CONFIRMED","ExaminationRequest",id.toString(),"Practice confirmed");
        return Map.of("completed",true);
    }

    @GetMapping("/{id}/readiness")
    public List<Map<String, Object>> readiness(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        findAuthorized(id, actor);
        return readinessTrackerService.getTasks(id).stream().map(this::toTaskDto).toList();
    }

    public record DisabilityEvidenceDto(
            @NotBlank @Pattern(regexp = "SUBORNO_NAGORIK_CARD|CIVIL_SURGEON_CERTIFICATE|UPAZILA_CERTIFICATE")
            String evidenceType
    ) {}

    /**
     * Checklist confirmation only: the examinee states which disability
     * evidence they hold (Suborno Nagorik card OR Civil Surgeon / Upazila
     * Health Complex certificate). No document upload is accepted or stored.
     */
    @PostMapping("/{id}/readiness/disability-evidence")
    public Map<String, Object> confirmDisabilityEvidence(@PathVariable UUID id,
                                                         @Valid @RequestBody DisabilityEvidenceDto dto) {
        User actor = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = findAuthorized(id, actor);
        if (!req.getExaminee().getId().equals(actor.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "Only the examinee can confirm their own disability evidence status.");
        }
        readinessTrackerService.markCompleted(id, "DISABILITY_EVIDENCE",
                "Evidence held (status only, no upload): " + dto.evidenceType());
        auditService.record(actor, "DISABILITY_EVIDENCE_CONFIRMED", "ExaminationRequest", id.toString(),
                "Disability evidence type confirmed by examinee (status only): " + dto.evidenceType());
        return Map.of("taskKey", "DISABILITY_EVIDENCE", "status", "COMPLETED",
                "evidenceType", dto.evidenceType(), "uploadAccepted", false);
    }

    @PostMapping("/{id}/sos-link")
    public Map<String, Object> generateSos(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        return sosService.createSosLink(id, actor);
    }

    @GetMapping("/{id}/application-preview")
    public Map<String, Object> applicationPreview(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = findAuthorized(id, actor);
        List<ScribeMatch> matches = matchRepository.findByRequestIdOrderBySlotTypeAsc(id);

        Map<String, Object> doc = new LinkedHashMap<>();
        doc.put("disclaimer", "খসড়া আবেদনপত্র (DEMO DRAFT) — এটি পরীক্ষা কর্তৃপক্ষের চূড়ান্ত অনুমোদন সনদ নয়।");
        doc.put("policyVersion", req.getPolicyVersion().getVersionLabel());
        doc.put("policySourceUrl", req.getPolicyVersion().getSourceUrl());
        doc.put("request", toRequestSummary(req));
        doc.put("examineeName", req.getExaminee().getFullName());
        doc.put("nominations", matches.stream().map(this::toMatchDto).toList());
        doc.put("totalAllowedMinutes", req.getDurationMinutes() + req.getExtraTimeMinutes());
        doc.put("generatedAt", Instant.now().toString());
        return doc;
    }

    @GetMapping("/{id}/audit")
    public List<Map<String, Object>> audit(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        findAuthorized(id, actor);
        List<AuditLog> logs = auditService.forResource(id.toString());
        return logs.stream().map(l -> Map.<String, Object>of(
                "id", l.getId(),
                "action", l.getAction(),
                "actorEmail", l.getActorEmail() != null ? l.getActorEmail() : "system",
                "details", l.getDetailsRedacted() != null ? l.getDetailsRedacted() : "",
                "createdAt", l.getCreatedAt().toString()
        )).toList();
    }

    private ExaminationRequest findAuthorized(UUID id, User actor) {
        ExaminationRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Examination request not found."));
        // BOLA/IDOR protection: Examinees may only view their own requests.
        if (actor.getRole() == UserRole.SCRIBE || actor.getRole() == UserRole.EXAMINEE && !req.getExaminee().getId().equals(actor.getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Examination request not found.");
        }
        return req;
    }

    private Map<String, Object> toRequestSummary(ExaminationRequest r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("examineeName", r.getExaminee().getFullName());
        m.put("examLevel", r.getExamLevel());
        m.put("examName", r.getExamName());
        m.put("subject", r.getSubject());
        m.put("examStartsAt", r.getExamStartsAt().toString());
        m.put("durationMinutes", r.getDurationMinutes());
        m.put("extraTimeMinutes", r.getExtraTimeMinutes());
        m.put("centreName", r.getCentreName());
        m.put("locationArea", r.getLocationArea());
        m.put("preferredLanguage", r.getPreferredLanguage());
        m.put("requiredAccommodations", r.getRequiredAccommodations() != null ? r.getRequiredAccommodations() : "");
        m.put("status", r.getStatus());
        m.put("policyVersion", r.getPolicyVersion().getVersionLabel());
        m.put("policyOutcome", r.getPolicyOutcome());
        m.put("policyReasonBn", r.getPolicyReasonBn() != null ? r.getPolicyReasonBn() : "");
        m.put("policyReasonEn", r.getPolicyReasonEn() != null ? r.getPolicyReasonEn() : "");
        m.put("centreNotified", r.isCentreNotified());
        boolean lateRequest = ReadinessTrackerService.isLateRequest(r.getCreatedAt(), r.getExamStartsAt());
        m.put("lateRequestWarning", lateRequest);
        m.put("lateRequest", lateRequest);
        m.put("lateRequestWarningBn", lateRequest
                ? "সতর্কতা: আবেদনটি পরীক্ষার ৭ দিনের কম সময় আগে করা হয়েছে; লিখিত কেন্দ্র-নোটিশসহ সব প্রস্তুতির সময়সীমা (পরীক্ষার অন্তত ৭ দিন আগে) ইতিমধ্যে পেরিয়ে গেছে। কর্তৃপক্ষের সঙ্গে দ্রুত যোগাযোগ করুন।"
                : "");
        m.put("lateRequestWarningEn", lateRequest
                ? "Warning: this request was created less than 7 days before the exam; every readiness deadline (at least 7 days before the exam, including the written centre notice) has already passed. Contact the authority urgently."
                : "");
        m.put("createdAt", r.getCreatedAt().toString());
        return m;
    }

    private Map<String, Object> toRequestDetail(ExaminationRequest r) {
        Map<String, Object> detail = toRequestSummary(r);
        detail.put("notes", r.getNotes() != null ? r.getNotes() : "");
        detail.put("matches", matchRepository.findByRequestIdOrderBySlotTypeAsc(r.getId()).stream().map(this::toMatchDto).toList());
        var tasks = readinessTrackerService.getTasks(r.getId());
        detail.put("readiness", tasks.stream().map(this::toTaskDto).toList());
        detail.put("disabilityEvidenceStatus", tasks.stream()
                .filter(t -> "DISABILITY_EVIDENCE".equals(t.getTaskKey()))
                .map(ReadinessTask::getStatus)
                .findFirst().orElse("PENDING"));
        return detail;
    }

    private Map<String, Object> toMatchDto(ScribeMatch m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("scribeUserId", m.getScribe().getId());
        map.put("scribeName", m.getScribe().getFullName());
        map.put("slotType", m.getSlotType());
        map.put("status", m.getStatus());
        map.put("matchScore", m.getMatchScore());
        map.put("matchExplanation", m.getMatchExplanation());
        map.put("chaperoneName", m.getChaperoneName() != null ? m.getChaperoneName() : "");
        map.put("safeguardingRequired", m.isSafeguardingRequired());
        map.put("safeguardingCleared", m.isSafeguardingCleared());
        map.put("authorityDecision", m.getAuthorityDecision());
        map.put("authorityReason", m.getAuthorityReason() != null ? m.getAuthorityReason() : "");
        map.put("updatedAt", m.getUpdatedAt().toString());
        return map;
    }

    private Map<String, Object> toTaskDto(ReadinessTask t) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", t.getId());
        map.put("taskKey", t.getTaskKey());
        map.put("titleBn", t.getTitleBn());
        map.put("titleEn", t.getTitleEn());
        map.put("ownerRole", t.getOwnerRole());
        map.put("dueAt", t.getDueAt().toString());
        map.put("status", t.getStatus());
        map.put("evidenceNote", t.getEvidenceNote() != null ? t.getEvidenceNote() : "");
        return map;
    }
}
