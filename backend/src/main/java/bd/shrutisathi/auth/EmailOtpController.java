package bd.shrutisathi.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class EmailOtpController {
    private final EmailOtpService otpService;

    public EmailOtpController(EmailOtpService otpService) {
        this.otpService = otpService;
    }

    public record VerifyOtpRequest(@NotBlank @Email String email,
                                   @NotBlank @Pattern(regexp = "\\d{6}") String otp) {}
    public record ResendOtpRequest(@NotBlank @Email String email) {}

    @PostMapping("/verify-otp")
    public Map<String, Object> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        return otpService.verify(request.email(), request.otp());
    }

    @PostMapping("/resend-otp")
    public Map<String, Object> resendOtp(@Valid @RequestBody ResendOtpRequest request) {
        return otpService.resend(request.email());
    }
}
