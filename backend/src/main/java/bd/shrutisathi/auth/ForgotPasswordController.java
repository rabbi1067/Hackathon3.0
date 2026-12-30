package bd.shrutisathi.auth;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.notifications.NotificationService;
import bd.shrutisathi.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Non-enumerating simulated password reset request endpoint (demo mode).
 * Email remains fixed/immutable; no real email is dispatched during the hackathon.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class ForgotPasswordController {

    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public ForgotPasswordController(UserRepository userRepository,
                                    NotificationService notificationService,
                                    AuditService auditService) {
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    public record ForgotPasswordRequest(@Email @NotBlank String email) {}

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(@Valid @RequestBody ForgotPasswordRequest body) {
        String normalizedEmail = body.email().trim().toLowerCase();
        userRepository.findByEmailIgnoreCase(normalizedEmail).ifPresent(user -> {
            notificationService.sendSimulated(
                    "EMAIL",
                    user.getEmail(),
                    "Password reset request received (SIMULATED — DEMO MODE, no real email sent)."
            );
            auditService.record(user, "PASSWORD_RESET_REQUESTED", "User", user.getId().toString(),
                    "Simulated password reset email triggered (email address remains fixed)");
        });

        // Always return a generic response to prevent account enumeration.
        return Map.of(
                "accepted", true,
                "simulated", true,
                "message", "If an account exists for this fixed email, a password reset notice has been logged (SIMULATED in demo mode — no real email is sent)."
        );
    }
}
