package bd.shrutisathi.auth;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final boolean demoMode;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final bd.shrutisathi.common.security.ClientIpResolver clientIpResolver;

    public AuthController(UserRepository userRepository, PasswordEncoder passwordEncoder, AuditService auditService,
                          bd.shrutisathi.common.security.ClientIpResolver clientIpResolver,
                          @org.springframework.beans.factory.annotation.Value("${app.demo-mode:false}") boolean demoMode) {
        this.demoMode = demoMode;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.clientIpResolver = clientIpResolver;
    }

    public record LoginRequest(@Email @NotBlank @jakarta.validation.constraints.Size(max=160) String email,
                               @NotBlank @jakarta.validation.constraints.Size(max=72) String password) {}

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest body, HttpServletRequest request) {
        User user = userRepository.findByEmailIgnoreCase(body.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password."));

        if ((!demoMode && user.isDemoAccount())
                || body.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72
                || !passwordEncoder.matches(body.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password.");
        }
        if (user.isBlocked()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_BLOCKED",
                    "This account has been suspended by the administrator.");
        }

        // Regenerate session ID on login to prevent session fixation.
        HttpSession existing = request.getSession(false);
        if (existing != null) existing.invalidate();

        var auth = new UsernamePasswordAuthenticationToken(
                user.getId().toString(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);

        HttpSession newSession = request.getSession(true);
        newSession.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);

        auditService.record(user, "LOGIN_SUCCESS", "User", user.getId().toString(),
                "Authenticated session created", clientIpResolver.resolve(request));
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
        m.put("demoAccount", u.isDemoAccount());
        m.put("avatarUrl", u.getAvatarUrl() != null ? u.getAvatarUrl() : "");
        return m;
    }
}
