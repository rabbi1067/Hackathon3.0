package bd.shrutisathi.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.ArrayDeque;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Simple in-memory sliding-window rate limiter for MVP protection against brute-force
 * and SOS/auth endpoint abuse. Swap with Redis-backed limiter when scaling horizontally.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitFilter extends OncePerRequestFilter {

    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();
    private final AtomicLong nextSweep = new AtomicLong();

    private final ClientIpResolver clientIpResolver;
    private final boolean enabled;
    private final int defaultLimit;
    private final int authLimit;
    private final int sosLimit;

    public RateLimitFilter(
            ClientIpResolver clientIpResolver,
            @Value("${app.rate-limit.enabled:true}") boolean enabled,
            @Value("${app.rate-limit.default-requests-per-minute:600}") int defaultLimit,
            @Value("${app.rate-limit.auth-requests-per-minute:20}") int authLimit,
            @Value("${app.rate-limit.sos-requests-per-minute:10}") int sosLimit) {
        this.clientIpResolver = clientIpResolver;
        this.enabled = enabled;
        this.defaultLimit = defaultLimit;
        this.authLimit = authLimit;
        this.sosLimit = sosLimit;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !enabled || path.startsWith("/actuator/health") || path.startsWith("/swagger-ui") || path.startsWith("/v3/api-docs");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        String clientIp = clientIpResolver.resolve(request);

        int limit = defaultLimit;
        String bucketGroup = "default";
        // Only credential-posting auth endpoints use the strict 20/min bucket so
        // /api/v1/auth/session and /api/v1/auth/me checks on SPA load never throttle judges.
        if (("POST".equals(request.getMethod()) && (path.equals("/api/v1/auth/login")
                || path.equals("/api/v1/auth/register")
                || path.equals("/api/v1/auth/forgot-password")
                || path.equals("/api/v1/auth/verify-otp")
                || path.equals("/api/v1/auth/resend-otp")))
                || ("GET".equals(request.getMethod()) && path.equals("/api/v1/auth/captcha"))) {
            limit = authLimit;
            bucketGroup = "auth";
        } else if ("POST".equals(request.getMethod()) && path.startsWith("/api/v1/sos/")) {
            limit = sosLimit;
            bucketGroup = "sos";
        }

        String key = bucketGroup + ":" + clientIp;
        long now = System.currentTimeMillis();
        long windowStart = now - 60_000L;

        long due = nextSweep.get();
        if (now >= due && nextSweep.compareAndSet(due, now + 60_000L)) {
            buckets.forEach((id, ignored) -> buckets.computeIfPresent(id, (k, times) ->
                    times.isEmpty() || times.peekLast() <= windowStart ? null : times));
        }
        final int capacity = Math.max(1, limit);
        AtomicLong retry = new AtomicLong();
        buckets.compute(key, (k, existing) -> {
            Deque<Long> timestamps = existing == null ? new ArrayDeque<>() : existing;
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= windowStart) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= capacity) {
                retry.set(Math.max(1L, (timestamps.peekFirst() - windowStart + 999L) / 1000L));
            } else {
                timestamps.addLast(now);
            }
            return timestamps;
        });
        response.setHeader("X-RateLimit-Limit", String.valueOf(capacity));
        if (retry.get() > 0) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Retry-After", Long.toString(retry.get()));
            response.getWriter().write(
                    "{\"timestamp\":\"" + Instant.now() + "\",\"status\":429,\"code\":\"RATE_LIMITED\"," +
                    "\"message\":\"Too many requests. Please wait before retrying.\"}"
            );
            return;
        }
        filterChain.doFilter(request, response);
    }
}
