package bd.shrutisathi.admin;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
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

    public AdminController(UserRepository userRepository,
                           ExaminationRequestRepository requestRepository,
                           AuditService auditService) {
        this.userRepository = userRepository;
        this.requestRepository = requestRepository;
        this.auditService = auditService;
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
    public Map<String, Object> updateUser(@PathVariable UUID id, @RequestBody UpdateUserDto dto, HttpServletRequest request) {
        User admin = CurrentUserResolver.require(userRepository);
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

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
                target.setRole(UserRole.valueOf(dto.role().trim().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ROLE", "Role must be EXAMINEE, SCRIBE, AUTHORITY, or ADMIN.");
            }
        }
        if (dto.verified() != null) {
            target.setVerified(dto.verified());
        }
        target = userRepository.save(target);

        auditService.record(admin, "ADMIN_USER_UPDATED", "User", target.getId().toString(),
                "Updated " + oldEmail + " -> " + target.getEmail() + " (role=" + target.getRole() + ", verified=" + target.isVerified() + ")",
                ClientIpResolver.resolve(request));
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
        boolean nextBlocked = Boolean.TRUE.equals(body.get("blocked"));
        target.setBlocked(nextBlocked);
        target = userRepository.save(target);

        auditService.record(admin, nextBlocked ? "ADMIN_USER_BLOCKED" : "ADMIN_USER_UNBLOCKED", "User", target.getId().toString(),
                (nextBlocked ? "Blocked " : "Unblocked ") + target.getEmail(), ClientIpResolver.resolve(request));
        return toUserDto(target);
    }

    @DeleteMapping("/users/{id}")
    @Transactional
    public Map<String, Object> deleteUser(@PathVariable UUID id) {
        User admin = CurrentUserResolver.require(userRepository);
        if (admin.getId().equals(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "CANNOT_DELETE_SELF", "Super Admin cannot delete the currently signed-in account.");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        String email = target.getEmail();
        userRepository.delete(target);
        auditService.record(admin, "ADMIN_USER_DELETED", "User", id.toString(), "Deleted account " + email);
        return Map.of("deleted", true, "id", id);
    }

    @PatchMapping("/requests/{id}")
    @Transactional
    public Map<String, Object> updateRequest(@PathVariable UUID id, @Valid @RequestBody UpdateRequestDto dto) {
        User admin = CurrentUserResolver.require(userRepository);
        ExaminationRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Request not found."));
        if (dto.status() != null && !dto.status().isBlank()) req.setStatus(dto.status().trim().toUpperCase());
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
        requestRepository.delete(req);
        auditService.record(admin, "ADMIN_REQUEST_DELETED", "ExaminationRequest", id.toString(),
                "Deleted examination request " + req.getExamName());
        return Map.of("deleted", true, "id", id);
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
            m.put("ipAddress", l.getIpAddress());
            m.put("createdAt", l.getCreatedAt().toString());
            return m;
        }).toList();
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
