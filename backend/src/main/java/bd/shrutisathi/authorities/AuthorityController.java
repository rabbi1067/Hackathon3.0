package bd.shrutisathi.authorities;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.notifications.NotificationService;
import bd.shrutisathi.readiness.ReadinessTrackerService;
import bd.shrutisathi.users.UserRole;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/authority")
public class AuthorityController {

    private final ExaminationRequestRepository requestRepository;
    private final ScribeMatchRepository matchRepository;
    private final ReadinessTrackerService readinessTrackerService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final UserRepository userRepository;
    private final bd.shrutisathi.matching.ScribeMatchingService matching;

    public AuthorityController(ExaminationRequestRepository requestRepository,
                               ScribeMatchRepository matchRepository,
                               ReadinessTrackerService readinessTrackerService,
                               NotificationService notificationService,
                               AuditService auditService,
                               UserRepository userRepository, bd.shrutisathi.matching.ScribeMatchingService matching) {
        this.matching = matching;
        this.requestRepository = requestRepository;
        this.matchRepository = matchRepository;
        this.readinessTrackerService = readinessTrackerService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.userRepository = userRepository;
    }

    public record DecisionDto(@NotBlank String decision, @NotBlank String reason) {}

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@RequestParam(defaultValue = "false") boolean blind) {
        User currentUser = CurrentUserResolver.require(userRepository);
        boolean isAdmin = currentUser.getRole() == UserRole.ADMIN;
        List<ExaminationRequest> all = requestRepository.findAllByOrderByCreatedAtDesc();
        long approved = all.stream().filter(r -> "APPROVED".equals(r.getStatus())).count();
        long pending = all.stream().filter(r -> !"APPROVED".equals(r.getStatus()) && !"REJECTED".equals(r.getStatus())).count();
        long notified = all.stream().filter(ExaminationRequest::isCentreNotified).count();

        // Single batched query to avoid N+1 lookup per examination request.
        Map<UUID, List<ScribeMatch>> matchesByRequest = all.isEmpty()
                ? Map.of()
                : matchRepository.findByRequestIdInOrderBySlotTypeAsc(all.stream().map(ExaminationRequest::getId).toList())
                        .stream()
                        .collect(java.util.stream.Collectors.groupingBy(
                                sm -> sm.getRequest().getId(),
                                LinkedHashMap::new,
                                java.util.stream.Collectors.toList()));

        List<Map<String, Object>> queue = all.stream().map(r -> {
            List<ScribeMatch> matches = matchesByRequest.getOrDefault(r.getId(), List.of());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("examName", r.getExamName());
            m.put("examLevel", r.getExamLevel());
            m.put("subject", r.getSubject());
            m.put("examineeName", blind ? "Hidden (blind review)" : r.getExaminee().getFullName());
            m.put("centreName", r.getCentreName());
            m.put("durationMinutes", r.getDurationMinutes());
            m.put("extraTimeMinutes", r.getExtraTimeMinutes());
            m.put("status", r.getStatus());
            m.put("policyVersion", r.getPolicyVersion().getVersionLabel());
            m.put("centreNotified", r.isCentreNotified());
            m.put("matches", matches.stream().map(sm -> Map.<String, Object>of(
                    "id", sm.getId(),
                    "slotType", sm.getSlotType(),
                    "scribeName", blind ? "Hidden (blind review)" : sm.getScribe().getFullName(),
                    "status", sm.getStatus(),
                    "safeguardingRequired", sm.isSafeguardingRequired(),
                    "safeguardingCleared", sm.isSafeguardingCleared(),
                    "authorityDecision", sm.getAuthorityDecision(),
                    "authorityReason", sm.getAuthorityReason() != null ? sm.getAuthorityReason() : ""
            )).toList());
            return m;
        }).toList();

        return Map.of(
                "summary", Map.of(
                        "totalRequests", all.size(),
                        "pendingReview", pending,
                        "approved", approved,
                        "centresNotified", notified
                ),
                "requests", queue,
                "auditLogs", (isAdmin ? auditService.recent() : auditService.recentForActor(currentUser.getEmail()))
                        .stream().limit(50).map(l -> Map.<String, Object>of(
                        "id", l.getId(),
                        "action", l.getAction(),
                        "actorEmail", l.getActorEmail() != null ? l.getActorEmail() : "system",
                        "resourceType", l.getResourceType(),
                        "resourceId", l.getResourceId() != null ? l.getResourceId() : "",
                        "details", l.getDetailsRedacted() != null ? l.getDetailsRedacted() : "",
                        "createdAt", l.getCreatedAt().toString()
                )).toList()
        );
    }

    @PostMapping("/matches/{matchId}/decision")
    @Transactional
    public Map<String, Object> decide(@PathVariable UUID matchId, @Valid @RequestBody DecisionDto dto) {
        User authority = CurrentUserResolver.require(userRepository);
        ScribeMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found."));

        String normalized = dto.decision().trim().toUpperCase();
        if (!"APPROVED".equals(normalized) && !"REJECTED".equals(normalized)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DECISION", "Decision must be APPROVED or REJECTED.");
        }

        if (!"ACCEPTED".equals(match.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,"NOT_ACCEPTED","Scribe acceptance required before a decision.");
        }
        if ("APPROVED".equals(normalized) && match.isSafeguardingRequired() && !match.isSafeguardingCleared()) {
            throw new ApiException(HttpStatus.CONFLICT,"CONSENT_REQUIRED","Guardian consent is required first.");
        }
        match.setAuthorityDecision(normalized);
        match.setAuthorityReason(dto.reason().trim());
        match.setAuthorityDecidedBy(authority);
        match.setAuthorityDecidedAt(Instant.now());
        if ("APPROVED".equals(normalized)) {
            match.setStatus("APPROVED");
            if ("PRIMARY".equals(match.getSlotType())) {
                match.getRequest().setStatus("APPROVED");
            readinessTrackerService.markCompleted(match.getRequest().getId(), "AUTHORITY_DECISION",
                    "Approved by " + authority.getFullName() + ": " + dto.reason().trim());
            }
        } else {
            matching.reject(match,dto.reason().trim(),authority);
        }
        matchRepository.save(match);
        requestRepository.save(match.getRequest());

        auditService.record(authority, "AUTHORITY_" + normalized, "ScribeMatch", match.getId().toString(),
                "Human authority decision: " + normalized + " | Reason: " + dto.reason().trim());

        return Map.of(
                "matchId", match.getId(),
                "authorityDecision", match.getAuthorityDecision(),
                "authorityReason", match.getAuthorityReason(),
                "requestStatus", match.getRequest().getStatus()
        );
    }

    @PostMapping("/requests/{requestId}/notify-centre")
    @Transactional
    public Map<String, Object> notifyCentre(@PathVariable UUID requestId) {
        User authority = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = requestRepository.lockRequest(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Request not found."));

        if (!"APPROVED".equals(req.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,"NOT_APPROVED","Approve the primary scribe first.");
        }
        if (req.isCentreNotified()) {
            return Map.of("requestId",requestId,"centreNotified",true,"simulatedNotice","Centre previously notified (simulated).","alreadyNotified",true);
        }
        req.setCentreNotified(true);
        req.setCentreNotifiedAt(Instant.now());
        requestRepository.save(req);

        String notice = notificationService.sendSimulated("EMAIL", req.getCentreName(),
                "Examination support notice recorded for " + req.getExamName() + " (" + req.getExtraTimeMinutes() + " min extra time).");
        readinessTrackerService.markCompleted(requestId, "CENTRE_NOTIFICATION", "Centre notice recorded by " + authority.getFullName());
        auditService.record(authority, "CENTRE_NOTIFIED", "ExaminationRequest", requestId.toString(),
                "Exam centre notification logged (simulated delivery in demo)");

        return Map.of("requestId", requestId, "centreNotified", true, "simulatedNotice", notice);
    }
}
