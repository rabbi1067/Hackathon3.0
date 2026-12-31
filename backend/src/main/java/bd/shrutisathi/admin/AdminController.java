package bd.shrutisathi.admin;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
import bd.shrutisathi.common.state.StateMachine;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.safeguarding.GuardianConsentService;
import bd.shrutisathi.sos.SosVolunteerInterestRepository;
import jakarta.validation.Valid;
import bd.shrutisathi.common.security.ClientIpResolver;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Super Admin (ADMIN role only) management API.
 * Enforces email immutability: email can never be changed via update endpoints.
 */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final UserRepository userRepository;
    private final ExaminationRequestRepository requestRepository;
    private final AuditService auditService;
    private final ClientIpResolver clientIpResolver;
    private final ScribeMatchRepository matchRepository;
    private final GuardianConsentService guardianConsentService;
    private final SosVolunteerInterestRepository volunteerInterestRepository;

    public AdminController(UserRepository userRepository,
                           ExaminationRequestRepository requestRepository,
                           AuditService auditService,
                           ClientIpResolver clientIpResolver,
                           ScribeMatchRepository matchRepository,
                           GuardianConsentService guardianConsentService,
                           SosVolunteerInterestRepository volunteerInterestRepository) {
        this.userRepository = userRepository;
        this.requestRepository = requestRepository;
        this.auditService = auditService;
        this.clientIpResolver = clientIpResolver;
        this.matchRepository = matchRepository;
        this.guardianConsentService = guardianConsentService;
        this.volunteerInterestRepository = volunteerInterestRepository;
    }

    /** Seeded demo accounts are shared by every visitor: never editable. */
    private static void requireNotDemoAccount(User target) {
        if (target.isDemoAccount()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "DEMO_ACCOUNT_PROTECTED",
                    "Seeded demo accounts cannot be edited, re-roled, blocked, or deleted.");
        }
    }

    public record UpdateUserDto(
            @Size(min = 2, max = 120) String fullName,
            @jakarta.validation.constraints.Email @Size(max = 160) String email,
            String role,
            Boolean verified,
            @Size(max = 32) String phoneMasked
    ) {}

    public record UpdateRequestDto(
            String status,
            @Size(max = 200) String centreName,
            @Size(max = 1000) String notes
    ) {}

    @GetMapping("/users")
    public List<Map<String, Object>> listUsers() {
        return userRepository.findAll().stream().map(this::toUserDto).toList();
    }

    @PatchMapping("/users/{id}")
    @Transactional
    public Map<String, Object> updateUser(@PathVariable UUID id, @Valid @RequestBody UpdateUserDto dto, HttpServletRequest request) {
        User admin = CurrentUserResolver.require(userRepository);
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        requireSuperAdminProtection(admin, target, request, "UPDATE");
        requireNotDemoAccount(target);
        if (admin.getId().equals(id) && dto.role() != null && !"ADMIN".equalsIgnoreCase(dto.role().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "CANNOT_DEMOTE_SELF", "You cannot change your own role.");
        }

        String oldEmail = target.getEmail();
        final UUID targetId = target.getId();
        if (dto.email() != null && !dto.email().isBlank()) {
            String nextEmail = dto.email().trim().toLowerCase();
            if (!nextEmail.equalsIgnoreCase(oldEmail)) {
                userRepository.findByEmailIgnoreCase(nextEmail).ifPresent(existing -> {
                    if (!existing.getId().equals(targetId)) {
                        throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "Another account already uses this email.");
                    }
                });
                target.setEmail(nextEmail);
            }
        }
        if (dto.fullName() != null && !dto.fullName().isBlank()) {
            target.setFullName(dto.fullName().trim());
        }
        if (dto.phoneMasked() != null) {
            target.setPhoneMasked(dto.phoneMasked().trim());
        }
        if (dto.role() != null && !dto.role().isBlank()) {
            try {
                UserRole nextRole = UserRole.valueOf(dto.role().trim().toUpperCase());
                if (nextRole == UserRole.SUPER_ADMIN && admin.getRole() != UserRole.SUPER_ADMIN) {
                    throw new ApiException(HttpStatus.FORBIDDEN, "SUPER_ADMIN_ROLE_PROTECTED",
                            "Only a Super Admin can assign the Super Admin role.");
                }
                target.setRole(nextRole);
            } catch (IllegalArgumentException e) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ROLE",
                        "Role must be EXAMINEE, SCRIBE, AUTHORITY, ADMIN, or SUPER_ADMIN.");
            }
        }
        if (dto.verified() != null) {
            target.setVerified(dto.verified());
        }
        target = userRepository.save(target);

        auditService.record(admin, "ADMIN_USER_UPDATED", "User", target.getId().toString(),
                "Updated " + oldEmail + " -> " + target.getEmail() + " (role=" + target.getRole() + ", verified=" + target.isVerified() + ")",
                clientIpResolver.resolve(request));
        return toUserDto(target);
    }

    @PatchMapping("/users/{id}/block")
    @Transactional
    public Map<String, Object> toggleBlock(@PathVariable UUID id, @RequestBody Map<String, Boolean> body, HttpServletRequest request) {
        User admin = CurrentUserResolver.require(userRepository);
        if (admin.getId().equals(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "CANNOT_BLOCK_SELF", "Super Admin cannot block the currently signed-in account.");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        requireSuperAdminProtection(admin, target, request, "BLOCK");
        requireNotDemoAccount(target);
        if (body.get("blocked") == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BLOCK_STATE_REQUIRED", "Specify the blocked state.");
        }
        boolean nextBlocked = body.get("blocked");
        target.setBlocked(nextBlocked);
        target = userRepository.save(target);

        auditService.record(admin, nextBlocked ? "ADMIN_USER_BLOCKED" : "ADMIN_USER_UNBLOCKED", "User", target.getId().toString(),
                (nextBlocked ? "Blocked " : "Unblocked ") + target.getEmail(), clientIpResolver.resolve(request));
        return toUserDto(target);
    }

    @DeleteMapping("/users/{id}")
    @Transactional
    public Map<String, Object> deleteUser(@PathVariable UUID id, HttpServletRequest request) {
        User admin = CurrentUserResolver.require(userRepository);
        if (admin.getId().equals(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "CANNOT_DELETE_SELF", "Super Admin cannot delete the currently signed-in account.");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        requireSuperAdminProtection(admin, target, request, "DELETE");
        requireNotDemoAccount(target);
        String email = target.getEmail();
        userRepository.delete(target);
        auditService.record(admin, "ADMIN_USER_DELETED", "User", id.toString(), "Deleted account " + email);
        return Map.of("deleted", true, "id", id);
    }

    private void requireSuperAdminProtection(User actor, User target, HttpServletRequest request, String operation) {
        if (target.getRole() == UserRole.SUPER_ADMIN && actor.getRole() != UserRole.SUPER_ADMIN) {
            auditService.recordIndependent(actor, "SUPER_ADMIN_ADMIN_MUTATION_DENIED", "User",
                    target.getId().toString(), "Denied ADMIN " + operation + " against Super Admin account",
                    clientIpResolver.resolve(request));
            throw new ApiException(HttpStatus.FORBIDDEN, "SUPER_ADMIN_PROTECTED",
                    "Only a Super Admin can modify a Super Admin account.");
        }
    }

    @PatchMapping("/requests/{id}")
    @Transactional
    public Map<String, Object> updateRequest(@PathVariable UUID id, @Valid @RequestBody UpdateRequestDto dto) {
        User admin = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Request not found."));
        if (dto.status() != null && !dto.status().isBlank()) {
            String nextStatus = dto.status().trim().toUpperCase();
            if (!StateMachine.requestStatuses().contains(nextStatus)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STATUS",
                        "Status must be one of " + StateMachine.requestStatuses() + ".");
            }
            req.setStatus(nextStatus);
        }
        if (dto.centreName() != null && !dto.centreName().isBlank()) req.setCentreName(dto.centreName().trim());
        if (dto.notes() != null) req.setNotes(dto.notes().trim());
        req = requestRepository.save(req);

        auditService.record(admin, "ADMIN_REQUEST_UPDATED", "ExaminationRequest", id.toString(),
                "Updated request status=" + req.getStatus() + ", centre=" + req.getCentreName());
        return Map.of("id", req.getId(), "status", req.getStatus(), "centreName", req.getCentreName());
    }

    @DeleteMapping("/requests/{id}")
    @Transactional
    public Map<String, Object> deleteRequest(@PathVariable UUID id) {
        User admin = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Request not found."));
        if (!matchRepository.findByRequestIdOrderBySlotTypeAsc(id).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT,"REQUEST_HAS_MATCHES","Keep requests with scribe history for review.");
        }
        requestRepository.delete(req);
        requestRepository.flush();
        auditService.record(admin, "ADMIN_REQUEST_DELETED", "ExaminationRequest", id.toString(),
                "Deleted examination request " + req.getExamName());
        return Map.of("deleted", true, "id", id);
    }

    /**
     * ADMIN-only demo helper: the simulated guardian SMS link. The raw consent
     * token is never returned to the examinee/scribe; only an admin can fetch
     * this clearly labelled simulated link (fetching rotates the token, so
     * any previously issued link stops working).
     */
    @PostMapping("/guardian-consents/{matchId}/simulated-sms-link")
    @Transactional
    public Map<String, Object> simulatedGuardianSmsLink(@PathVariable UUID matchId) {
        User admin = CurrentUserResolver.require(userRepository);
        ScribeMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found."));
        if (!match.isSafeguardingRequired() || match.isSafeguardingCleared()
                || !java.util.Set.of("NOMINATED", "ACCEPTED").contains(match.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_STATE",
                    "Guardian consent is not pending for this assignment.");
        }
        Map<String, Object> result = guardianConsentService.issueSimulatedGuardianSmsLinkForAdmin(match);
        auditService.record(admin, "ADMIN_SIMULATED_GUARDIAN_SMS_VIEWED", "ScribeMatch", matchId.toString(),
                "Admin fetched the labelled simulated guardian SMS link (demo only)");
        return result;
    }

    /** ADMIN-only list of persisted SOS volunteer interest (synthetic/demo). */
    @GetMapping("/sos-volunteer-interests")
    public List<Map<String, Object>> sosVolunteerInterests() {
        CurrentUserResolver.require(userRepository);
        return volunteerInterestRepository.findAllByOrderByCreatedAtDesc().stream().map(v -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", v.getId());
            m.put("requestId", v.getRequest().getId());
            m.put("examLevel", v.getRequest().getExamLevel());
            m.put("locationArea", v.getRequest().getLocationArea());
            m.put("fullName", v.getFullName());
            m.put("gradeLevel", v.getGradeLevel());
            m.put("institution", v.getInstitution());
            m.put("status", v.getStatus());
            m.put("syntheticDemo", v.isSynthetic());
            m.put("createdAt", v.getCreatedAt().toString());
            return m;
        }).toList();
    }

    @GetMapping("/activity-logs")
    public List<Map<String, Object>> activityLogs() {
        return auditService.recent().stream().map(l -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", l.getId());
            m.put("action", l.getAction());
            m.put("actorEmail", l.getActorEmail() != null ? l.getActorEmail() : "system");
            m.put("resourceType", l.getResourceType());
            m.put("resourceId", l.getResourceId() != null ? l.getResourceId() : "");
            m.put("details", l.getDetailsRedacted() != null ? l.getDetailsRedacted() : "");
            m.put("ipMasked", maskIp(l.getIpAddress()));
            m.put("createdAt", l.getCreatedAt().toString());
            return m;
        }).toList();
    }

    private static String maskIp(String ip) {
        if (ip == null || ip.isBlank() || "internal".equalsIgnoreCase(ip)) return "internal";
        String trimmed = ip.trim();
        int lastDot = trimmed.lastIndexOf('.');
        if (lastDot > 0) return trimmed.substring(0, lastDot + 1) + "xxx";
        int lastColon = trimmed.lastIndexOf(':');
        if (lastColon > 0) return trimmed.substring(0, lastColon + 1) + "xxxx";
        return "masked";
    }

    private Map<String, Object> toUserDto(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("fullName", u.getFullName());
        m.put("email", u.getEmail());
        m.put("role", u.getRole().name());
        m.put("verified", u.isVerified());
        m.put("blocked", u.isBlocked());
        m.put("phoneMasked", u.getPhoneMasked() != null ? u.getPhoneMasked() : "");
        m.put("demoAccount", u.isDemoAccount());
        m.put("createdAt", u.getCreatedAt().toString());
        return m;
    }
}
