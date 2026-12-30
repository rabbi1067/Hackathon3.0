package bd.shrutisathi.sos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/sos")
public class SosController {

    private final SosService sosService;

    public SosController(SosService sosService) {
        this.sosService = sosService;
    }

    public record VolunteerInterestDto(
            @NotBlank @Size(max = 100) String fullName,
            @Min(1) @Max(20) int gradeLevel,
            @NotBlank @Size(max = 160) String institution
    ) {}

    @GetMapping("/{token}")
    public Map<String, Object> publicSummary(@PathVariable String token) {
        return sosService.getPublicSummary(token);
    }

    @PostMapping("/{token}/interest")
    public Map<String, Object> submitInterest(@PathVariable String token, @Valid @RequestBody VolunteerInterestDto dto) {
        return sosService.registerVolunteerInterest(token, dto.fullName().trim(), dto.gradeLevel(), dto.institution().trim());
    }
}
