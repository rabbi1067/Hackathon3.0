package bd.shrutisathi.safeguarding;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/guardian-consents")
public class GuardianConsentController {

    private final GuardianConsentService consentService;

    public GuardianConsentController(GuardianConsentService consentService) {
        this.consentService = consentService;
    }

    public record ConsentDecisionDto(boolean approved, @Size(max = 200) String signatureNote) {}

    @GetMapping("/token/{token}")
    public Map<String, Object> inspect(@PathVariable String token) {
        return consentService.inspectToken(token);
    }

    @PostMapping("/token/{token}")
    public Map<String, Object> decide(@PathVariable String token, @Valid @RequestBody ConsentDecisionDto dto) {
        return consentService.submitConsent(token, dto.approved(), dto.signatureNote());
    }
}
