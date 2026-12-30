package bd.shrutisathi.common.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Resolves the client IP for audit/rate-limit purposes.
 *
 * Forwarded headers are client-spoofable, so X-Forwarded-For / X-Real-IP are
 * honoured ONLY when app.security.trust-forwarded-headers=true — i.e. the app
 * sits behind a trusted reverse proxy that strips/overwrites those headers.
 * Otherwise the TCP peer address (getRemoteAddr) is used, so a client cannot
 * rotate fake IPs to dodge rate limits or poison audit logs.
 */
@Component
public class ClientIpResolver {

    private final boolean trustForwardedHeaders;

    public ClientIpResolver(
            @Value("${app.security.trust-forwarded-headers:false}") boolean trustForwardedHeaders) {
        this.trustForwardedHeaders = trustForwardedHeaders;
    }

    public String resolve(HttpServletRequest request) {
        if (request == null) return "internal";
        if (trustForwardedHeaders) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isBlank()) {
                return realIp.trim();
            }
        }
        String remote = request.getRemoteAddr();
        return remote != null ? remote : "unknown";
    }
}
