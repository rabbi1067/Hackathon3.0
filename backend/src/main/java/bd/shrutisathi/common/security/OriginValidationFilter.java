package bd.shrutisathi.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Enforces explicit Origin allowlist checks on browser-initiated unsafe requests
 * (POST/PUT/PATCH/DELETE) as defense-in-depth alongside HttpOnly + SameSite=Lax cookies
 * and CORS. Server-to-server requests without an Origin header are unaffected.
 */
public class OriginValidationFilter extends OncePerRequestFilter {

    private static final Set<String> UNSAFE_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");
    private final Set<String> trustedOrigins;

    public OriginValidationFilter(String allowedOriginsCsv) {
        this.trustedOrigins = Arrays.stream((allowedOriginsCsv == null ? "" : allowedOriginsCsv).split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(s -> s.endsWith("/") ? s.substring(0, s.length() - 1) : s)
                .collect(Collectors.toUnmodifiableSet());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String method = request.getMethod();
        String origin = request.getHeader("Origin");
        if (UNSAFE_METHODS.contains(method) && origin != null && !origin.isBlank()) {
            String normalized = origin.trim();
            if (normalized.endsWith("/")) {
                normalized = normalized.substring(0, normalized.length() - 1);
            }
            if (!trustedOrigins.contains(normalized)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"code\":\"INVALID_ORIGIN\",\"message\":\"Cross-origin state-changing request rejected.\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }
}
