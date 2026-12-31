package bd.shrutisathi.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;

@Service
public class CaptchaService {
    private static final long TOKEN_LIFETIME_SECONDS = 300;
    private final byte[] secret;
    private final SecureRandom random = new SecureRandom();

    public CaptchaService(@Value("${app.security.captcha-secret:}") String configuredSecret) {
        if (configuredSecret == null || configuredSecret.isBlank()) {
            secret = new byte[32];
            random.nextBytes(secret);
        } else {
            secret = configuredSecret.getBytes(StandardCharsets.UTF_8);
        }
    }

    public record Challenge(String question, String token) {}

    public Challenge issue() {
        int first = random.nextInt(9) + 1;
        int second = random.nextInt(9) + 1;
        long expiresAt = Instant.now().plusSeconds(TOKEN_LIFETIME_SECONDS).getEpochSecond();
        String payload = first + ":" + second + ":" + expiresAt + ":" + Base64.getUrlEncoder()
                .withoutPadding().encodeToString(random.generateSeed(16));
        String encoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return new Challenge(first + " + " + second + " = ?", encoded + "." + sign(encoded));
    }

    public boolean verify(String token, String answer) { if (!Boolean.parseBoolean(System.getenv().getOrDefault("APP_CAPTCHA_ENABLED","false"))) return true;
        if (token == null || answer == null || token.length() > 512 || answer.length() > 4) return false;
        String[] parts = token.split("\\.", -1);
        if (parts.length != 2 || !MessageDigest.isEqual(
                sign(parts[0]).getBytes(StandardCharsets.US_ASCII),
                parts[1].getBytes(StandardCharsets.US_ASCII))) return false;
        try {
            String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = payload.split(":", -1);
            if (fields.length != 4) return false;
            int expected = Integer.parseInt(fields[0]) + Integer.parseInt(fields[1]);
            long expiresAt = Long.parseLong(fields[2]);
            return expiresAt >= Instant.now().getEpochSecond()
                    && expiresAt <= Instant.now().plusSeconds(TOKEN_LIFETIME_SECONDS + 5).getEpochSecond()
                    && Integer.toString(expected).equals(answer.trim());
        } catch (IllegalArgumentException malformed) {
            return false;
        }
    }

    private String sign(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(mac.doFinal(value.getBytes(StandardCharsets.US_ASCII)));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("HMAC-SHA256 unavailable", e);
        }
    }
}
