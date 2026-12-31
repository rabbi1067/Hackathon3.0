package bd.shrutisathi.security;

import bd.shrutisathi.common.security.ClientIpResolver;
import bd.shrutisathi.common.security.RateLimitFilter;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ClientIpAndRateLimitTest {

    private MockHttpServletRequest request(String method, String uri, String remoteAddr, String forwardedFor) {
        MockHttpServletRequest request = new MockHttpServletRequest(method, uri);
        request.setRequestURI(uri);
        request.setRemoteAddr(remoteAddr);
        if (forwardedFor != null) request.addHeader("X-Forwarded-For", forwardedFor);
        return request;
    }

    @Test
    void forwardedHeadersIgnoredUnlessTrustedProxyConfigured() {
        MockHttpServletRequest req = request("GET", "/api/v1/auth/me", "203.0.113.9", "198.51.100.1, 10.0.0.1");
        req.addHeader("X-Real-IP", "198.51.100.2");
        assertEquals("203.0.113.9", new ClientIpResolver(false).resolve(req),
                "client-supplied X-Forwarded-For must not be trusted by default");
        assertEquals("198.51.100.1", new ClientIpResolver(true).resolve(req),
                "behind a trusted proxy the first forwarded hop is the client");
    }

    @Test
    void authMeDoesNotBurnCredentialBucketAndSpoofedIpsDoNotDodgeLimit() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(new ClientIpResolver(false), true, 120, 1, 10);
        AtomicInteger chained = new AtomicInteger();
        FilterChain chain = (req, res) -> chained.incrementAndGet();

        // /auth/me is polled constantly: default bucket, not the 1/min auth bucket.
        for (int i = 0; i < 5; i++) {
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(request("GET", "/api/v1/auth/me", "203.0.113.9", null), res, chain);
            assertEquals(200, res.getStatus());
        }
        assertEquals(5, chained.get());

        // Credential endpoint: rotating spoofed X-Forwarded-For must not help.
        MockHttpServletResponse first = new MockHttpServletResponse();
        filter.doFilter(request("POST", "/api/v1/auth/login", "203.0.113.9", "198.51.100.1"), first, chain);
        assertEquals(200, first.getStatus());

        MockHttpServletResponse second = new MockHttpServletResponse();
        filter.doFilter(request("POST", "/api/v1/auth/login", "203.0.113.9", "198.51.100.99"), second, chain);
        assertEquals(429, second.getStatus());
        assertEquals("1", second.getHeader("X-RateLimit-Limit"));
        int delay = Integer.parseInt(second.getHeader("Retry-After"));
        org.junit.jupiter.api.Assertions.assertTrue(delay > 0 && delay <= 60);
    }

    @Test
    void sosReadDoesNotSpendVolunteerSubmissionQuota() throws Exception {
        var limiter = new RateLimitFilter(new ClientIpResolver(false), true, 120, 1, 1);
        String ip = "203.0.113.9";
        for (String method : new String[]{"GET", "GET", "POST"}) {
            var res = new MockHttpServletResponse();
            String uri = "/api/v1/sos/test" + ("POST".equals(method) ? "/interest" : "");
            limiter.doFilter(request(method, uri, ip, null), res, (req, resp) -> {});
            assertEquals(200, res.getStatus());
        }
        var limited = new MockHttpServletResponse();
        limiter.doFilter(request("POST", "/api/v1/sos/test/interest", ip, null), limited, (req, resp) -> {});
        assertEquals(429, limited.getStatus());
    }
}
