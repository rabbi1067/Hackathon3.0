package bd.shrutisathi.auth;

import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.common.security.ClientIpResolver;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UserRepository userRepository;
    @org.springframework.beans.factory.annotation.Value("${app.demo-mode:false}") private boolean demoMode;
    private final PasswordEncoder passwordEncoder;
    private final CaptchaService captchaService;
    private final AuthSessionService sessionService;

    public AuthController(UserRepository userRepository, PasswordEncoder passwordEncoder,
                          CaptchaService captchaService, AuthSessionService sessionService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.captchaService = captchaService;
        this.sessionService = sessionService;
    }

    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password,
                               String captchaToken, String captchaAnswer, String website) {}

    @GetMapping("/captcha")
    public CaptchaService.Challenge captcha() {
        return captchaService.issue();
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest body, HttpServletRequest request) {
        if (body.website() != null && !body.website().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BOT_REJECTED", "Unable to process login.");
        }
        User user = userRepository.findByEmailIgnoreCase(body.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password."));

        if (!user.isDemoAccount() && !captchaService.verify(body.captchaToken(), body.captchaAnswer())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CAPTCHA", "Complete the math check and try again.");
        }
        if (!passwordEncoder.matches(body.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password.");
        }
        if (user.isBlocked()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_BLOCKED",
                    "This account has been suspended by the administrator.");
        }
        if (!user.isEmailVerified()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "EMAIL_NOT_VERIFIED",
                    "Verify your email address before signing in.");
        }
        sessionService.establish(user, request, "LOGIN_SUCCESS", "Authenticated session created");
        return toUserDto(user);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        return Map.of("loggedOut", true);
    }

    @GetMapping("/session")
    public org.springframework.http.ResponseEntity<Map<String,Object>> session(java.security.Principal principal) {
        if (principal == null) return org.springframework.http.ResponseEntity.noContent().build();
        return org.springframework.http.ResponseEntity.ok(me());
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        User user = CurrentUserResolver.require(userRepository);
        return toUserDto(user);
    }

    static Map<String, Object> toUserDto(User u) {
        Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("fullName", u.getFullName());
        m.put("email", u.getEmail());
        m.put("phoneMasked", u.getPhoneMasked() != null ? u.getPhoneMasked() : "");
        m.put("role", u.getRole().name());
        m.put("verified", u.isVerified());
        m.put("emailVerified", u.isEmailVerified());
        m.put("demoAccount", u.isDemoAccount());
        m.put("avatarUrl", u.getAvatarUrl() != null ? u.getAvatarUrl() : "");
        return m;
    }
}
