package bd.shrutisathi.auth;

import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import bd.shrutisathi.users.UserRole;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth/google")
public class GoogleOAuthController {
    private static final String STATE_COOKIE = "SHRUTISATHI_GOOGLE_STATE";
    private final UserRepository users;
    private final org.springframework.security.crypto.password.PasswordEncoder encoder;
    private final AuthSessionService sessionService;
    private final RestClient restClient = RestClient.create();
    private final SecureRandom random = new SecureRandom();
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final String publicBaseUrl;
    private final boolean secureCookies;

    public GoogleOAuthController(UserRepository users,
                                 org.springframework.security.crypto.password.PasswordEncoder encoder,
                                 AuthSessionService sessionService,
                                 @Value("${app.google.client-id:}") String clientId,
                                 @Value("${app.google.client-secret:}") String clientSecret,
                                 @Value("${app.google.redirect-uri:https://shrutisathi.abidhasan27.me/api/v1/auth/google/callback}") String redirectUri,
                                 @Value("${app.public-base-url:http://localhost:3000}") String publicBaseUrl,
                                 @Value("${app.cookie-secure:false}") boolean secureCookies) {
        this.users = users;
        this.encoder = encoder;
        this.sessionService = sessionService;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.publicBaseUrl = publicBaseUrl;
        this.secureCookies = secureCookies;
    }

    @GetMapping("/start")
    public void start(HttpServletResponse response) {
        if (!configured()) {
            redirect(response, "/login?error=google_not_configured");
            return;
        }
        byte[] stateBytes = new byte[32];
        random.nextBytes(stateBytes);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(stateBytes);
        response.addHeader("Set-Cookie", ResponseCookie.from(STATE_COOKIE, state)
                .httpOnly(true).secure(secureCookies).sameSite("Lax").path("/")
                .maxAge(300).build().toString());
        String location = UriComponentsBuilder.fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", redirectUri)
                .queryParam("response_type", "code")
                .queryParam("scope", "openid email profile")
                .queryParam("state", state)
                .queryParam("prompt", "select_account")
                .build().encode().toUriString();
        response.setStatus(HttpStatus.FOUND.value());
        response.setHeader("Location", location);
    }

    @GetMapping("/callback")
    public void callback(@RequestParam(required = false) String code,
                         @RequestParam(required = false) String state,
                         @RequestParam(required = false) String error,
                         HttpServletRequest request,
                         HttpServletResponse response) {
        clearStateCookie(response);
        if (!configured()) {
            redirect(response, "/login?error=google_not_configured");
            return;
        }
        if (error != null || code == null || state == null || !state.equals(stateCookie(request))) {
            redirect(response, "/login?error=google_auth_failed");
            return;
        }
        try {
            LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("code", code);
            form.add("client_id", clientId);
            form.add("client_secret", clientSecret);
            form.add("redirect_uri", redirectUri);
            form.add("grant_type", "authorization_code");
            Map<?, ?> token = restClient.post()
                    .uri("https://oauth2.googleapis.com/token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(Map.class);
            Object accessToken = token == null ? null : token.get("access_token");
            if (!(accessToken instanceof String tokenValue) || tokenValue.isBlank()) {
                redirect(response, "/login?error=google_auth_failed");
                return;
            }

            Map<?, ?> info = restClient.get()
                    .uri(URI.create("https://www.googleapis.com/oauth2/v3/userinfo"))
                    .headers(headers -> headers.setBearerAuth(tokenValue))
                    .retrieve()
                    .body(Map.class);
            if (info == null || !Boolean.TRUE.equals(info.get("email_verified"))
                    || !(info.get("email") instanceof String email) || email.isBlank()) {
                redirect(response, "/login?error=google_email_unverified");
                return;
            }

            User user = users.findByEmailIgnoreCase(email.trim())
                    .orElseGet(() -> createGoogleUser(info, email.trim()));
            if (user.isBlocked()) {
                redirect(response, "/login?error=account_blocked");
                return;
            }
            user.setEmailVerified(true);
            if (user.getAvatarUrl() == null && info.get("picture") instanceof String picture
                    && picture.startsWith("https://")) {
                user.setAvatarUrl(picture);
            }
            user = users.save(user);
            sessionService.establish(user, request, "GOOGLE_LOGIN_SUCCESS", "Authenticated with verified Google email");
            redirect(response, "/examinee");
        } catch (RestClientException | ApiException failure) {
            redirect(response, "/login?error=google_auth_failed");
        }
    }

    private User createGoogleUser(Map<?, ?> info, String email) {
        String name = info.get("name") instanceof String value && !value.isBlank()
                ? value.strip() : email.substring(0, email.indexOf('@'));
        byte[] randomPassword = new byte[48];
        random.nextBytes(randomPassword);
        User user = new User(name, email, encoder.encode(Base64.getEncoder().encodeToString(randomPassword)),
                null, UserRole.EXAMINEE, false, false);
        user.setEmailVerified(true);
        if (info.get("picture") instanceof String picture && picture.startsWith("https://")) {
            user.setAvatarUrl(picture);
        }
        return users.save(user);
    }

    private boolean configured() {
        return clientId != null && !clientId.isBlank() && clientSecret != null && !clientSecret.isBlank();
    }

    private String stateCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) {
            if (STATE_COOKIE.equals(cookie.getName())) return cookie.getValue();
        }
        return null;
    }

    private void clearStateCookie(HttpServletResponse response) {
        response.addHeader("Set-Cookie", ResponseCookie.from(STATE_COOKIE, "")
                .httpOnly(true).secure(secureCookies).sameSite("Lax").path("/")
                .maxAge(0).build().toString());
    }

    private void redirect(HttpServletResponse response, String path) {
        response.setStatus(HttpStatus.FOUND.value());
        response.setHeader("Location", publicBaseUrl.replaceAll("/+$", "") + path);
    }
}
