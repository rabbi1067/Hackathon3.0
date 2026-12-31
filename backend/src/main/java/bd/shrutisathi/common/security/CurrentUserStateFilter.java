package bd.shrutisathi.common.security;

import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Re-checks the signed-in account against the database on every authenticated
 * request, so blocking, deleting, or role-changing a user takes effect
 * immediately instead of at next login (the session otherwise caches the
 * role granted at login time).
 *
 * Public endpoints and the credential endpoints (login/register/logout/
 * forgot-password) are skipped: a stale/blocked session must never break
 * public pages or lock someone out of logging in/out. Demo login is a normal
 * login and is unaffected.
 */
/**
 * Deliberately NOT a @Component/Filter bean: SecurityConfig instantiates it
 * inside the security chain only, so the servlet container (or MockMvc) never
 * also registers it as a plain servlet filter ahead of the security context.
 */
public class CurrentUserStateFilter extends OncePerRequestFilter {

    private final UserRepository userRepository;

    public CurrentUserStateFilter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        String method = request.getMethod();
        if (path.startsWith("/actuator/") || path.startsWith("/swagger-ui") || path.startsWith("/v3/api-docs")) {
            return true;
        }
        if (path.startsWith("/api/v1/public/") || path.startsWith("/api/v1/sos/")
                || path.startsWith("/api/v1/guardian-consents/token/")) {
            return true;
        }
        if ("GET".equals(method) && path.startsWith("/api/v1/policies/")) return true;
        if ("POST".equals(method) && "/api/v1/policies/simulate".equals(path)) return true;
        // Credential endpoints stay reachable with any stale session.
        return "POST".equals(method) && ("/api/v1/auth/login".equals(path)
                || "/api/v1/auth/register".equals(path)
                || "/api/v1/auth/logout".equals(path)
                || "/api/v1/auth/forgot-password".equals(path)
                || "/api/v1/auth/verify-otp".equals(path)
                || "/api/v1/auth/resend-otp".equals(path));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            filterChain.doFilter(request, response);
            return;
        }
        UUID userId;
        try {
            userId = UUID.fromString(auth.getName());
        } catch (IllegalArgumentException e) {
            reject(request, response, HttpStatus.UNAUTHORIZED, "INVALID_SESSION", "Session is invalid.");
            return;
        }

        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            reject(request, response, HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND", "Account no longer exists.");
            return;
        }
        if (user.isBlocked()) {
            reject(request, response, HttpStatus.FORBIDDEN, "ACCOUNT_BLOCKED",
                    "This account has been suspended by the administrator.");
            return;
        }

        // Role changed since login: rebuild the authentication with the current
        // role so old-role access (e.g. /api/v1/admin/**) is lost immediately.
        String currentAuthority = "ROLE_" + user.getRole().name();
        boolean roleCurrent = auth.getAuthorities().stream()
                .anyMatch(a -> currentAuthority.equals(a.getAuthority()));
        if (!roleCurrent) {
            Authentication refreshed = new UsernamePasswordAuthenticationToken(
                    user.getId().toString(), null,
                    List.of(new SimpleGrantedAuthority(currentAuthority)));
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(refreshed);
            SecurityContextHolder.setContext(context);
            HttpSession session = request.getSession(false);
            if (session != null) {
                session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
            }
        }

        filterChain.doFilter(request, response);
    }

    private void reject(HttpServletRequest request, HttpServletResponse response,
                        HttpStatus status, String code, String message) throws IOException {
        SecurityContextHolder.clearContext();
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(
                "{\"timestamp\":\"" + Instant.now() + "\",\"status\":" + status.value()
                        + ",\"code\":\"" + code + "\",\"message\":\"" + message + "\"}");
    }
}
