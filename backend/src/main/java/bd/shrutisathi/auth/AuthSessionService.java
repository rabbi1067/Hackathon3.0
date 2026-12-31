package bd.shrutisathi.auth;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.common.security.ClientIpResolver;
import bd.shrutisathi.users.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuthSessionService {
    private final AuditService auditService;
    private final ClientIpResolver clientIpResolver;

    public AuthSessionService(AuditService auditService, ClientIpResolver clientIpResolver) {
        this.auditService = auditService;
        this.clientIpResolver = clientIpResolver;
    }

    public void establish(User user, HttpServletRequest request, String auditAction, String details) {
        HttpSession existing = request.getSession(false);
        if (existing != null) existing.invalidate();

        var auth = new UsernamePasswordAuthenticationToken(
                user.getId().toString(), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);

        HttpSession session = request.getSession(true);
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        auditService.record(user, auditAction, "User", user.getId().toString(), details,
                clientIpResolver.resolve(request));
    }
}
