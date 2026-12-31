package bd.shrutisathi.users;

import bd.shrutisathi.auth.CurrentUserResolver;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/users/preferences")
public class PreferencesController {

    private final UserPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    public PreferencesController(UserPreferenceRepository preferenceRepository, UserRepository userRepository) {
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
    }

    public record UpdatePreferenceDto(
            @jakarta.validation.constraints.Pattern(regexp="light|dark|high-contrast|DARK_TEAL|LIGHT|HIGH_CONTRAST") String contrastTheme,
            @jakarta.validation.constraints.Pattern(regexp="bn|en") String languageCode,
            @jakarta.validation.constraints.DecimalMin("0.9") @jakarta.validation.constraints.DecimalMax("1.5") Double fontScale,
            Boolean reducedMotion) {}

    @GetMapping
    public Map<String, Object> get() {
        User user = CurrentUserResolver.require(userRepository);
        UserPreference p = preferenceRepository.findById(user.getId())
                .orElseGet(() -> preferenceRepository.save(new UserPreference(user.getId())));
        return toDto(p);
    }

    @PutMapping
    public Map<String, Object> update(@jakarta.validation.Valid @RequestBody UpdatePreferenceDto dto) {
        User user = CurrentUserResolver.require(userRepository);
        UserPreference p = preferenceRepository.findById(user.getId())
                .orElseGet(() -> new UserPreference(user.getId()));
        if (dto.contrastTheme() != null) p.setContrastTheme(dto.contrastTheme());
        if (dto.languageCode() != null) p.setLanguageCode(dto.languageCode());
        if (dto.fontScale() != null) p.setFontScale(Math.max(0.9, Math.min(1.5, dto.fontScale())));
        if (dto.reducedMotion() != null) p.setReducedMotion(dto.reducedMotion());
        p.setUpdatedAt(Instant.now());
        preferenceRepository.save(p);
        return toDto(p);
    }

    private Map<String, Object> toDto(UserPreference p) {
        return Map.of(
                "contrastTheme", p.getContrastTheme(),
                "languageCode", p.getLanguageCode(),
                "fontScale", p.getFontScale(),
                "reducedMotion", p.isReducedMotion()
        );
    }
}
