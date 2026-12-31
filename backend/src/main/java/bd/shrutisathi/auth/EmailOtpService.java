package bd.shrutisathi.auth;

import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;

@Service
public class EmailOtpService {
    private static final int MAX_ATTEMPTS = 5;
    private final UserRepository users;
    private final org.springframework.security.crypto.password.PasswordEncoder encoder;
    private final ObjectProvider<JavaMailSender> mailSenders;
    private final String smtpHost;
    private final String from;
    private final SecureRandom random = new SecureRandom();

    public EmailOtpService(UserRepository users,
                           org.springframework.security.crypto.password.PasswordEncoder encoder,
                           ObjectProvider<JavaMailSender> mailSenders,
                           @Value("${spring.mail.host:}") String smtpHost,
                           @Value("${app.mail.from:}") String from) {
        this.users = users;
        this.encoder = encoder;
        this.mailSenders = mailSenders;
        this.smtpHost = smtpHost;
        this.from = from;
    }

    public boolean isConfigured() {
        return smtpHost != null && !smtpHost.isBlank()
                && from != null && !from.isBlank()
                && mailSenders.getIfAvailable() != null;
    }

    public void issue(User user) {
        String otp = String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000));
        user.setEmailVerified(false);
        user.setOtpHash(encoder.encode(otp));
        user.setOtpExpiresAt(Instant.now().plusSeconds(600));
        user.setOtpAttempts(0);
        users.save(user);

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(user.getEmail());
        message.setSubject("Your ShrutiSathi verification code");
        message.setText("Your ShrutiSathi verification code is " + otp
                + ". It expires in 10 minutes. If you did not request this, ignore this message.");
        mailSenders.getObject().send(message);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public Map<String, Object> verify(String email, String otp) {
        User user = users.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> invalidOtp());
        if (user.isEmailVerified()) return Map.of("verified", true);
        if (user.getOtpHash() == null || user.getOtpExpiresAt() == null
                || user.getOtpExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.GONE, "OTP_EXPIRED", "The verification code expired. Request a new code.");
        }
        if (user.getOtpAttempts() >= MAX_ATTEMPTS) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "OTP_ATTEMPTS_EXCEEDED",
                    "Too many incorrect codes. Request a new verification code.");
        }
        user.setOtpAttempts(user.getOtpAttempts() + 1);
        if (!encoder.matches(otp, user.getOtpHash())) {
            users.save(user);
            throw invalidOtp();
        }
        user.setEmailVerified(true);
        user.setOtpHash(null);
        user.setOtpExpiresAt(null);
        user.setOtpAttempts(0);
        users.save(user);
        return Map.of("verified", true);
    }

    @Transactional
    public Map<String, Object> resend(String email) {
        User user = users.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (user != null && !user.isEmailVerified()) issue(user);
        return Map.of("sent", true, "message", "If verification is pending, a new code has been sent.");
    }

    private static ApiException invalidOtp() {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_OTP", "The verification code is incorrect.");
    }
}
