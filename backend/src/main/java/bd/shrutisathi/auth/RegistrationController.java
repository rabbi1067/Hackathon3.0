package bd.shrutisathi.auth;

import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.scribes.ScribeProfile;
import bd.shrutisathi.scribes.ScribeProfileRepository;
import bd.shrutisathi.users.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class RegistrationController {
    private final UserRepository users;
    private final ScribeProfileRepository profiles;
    private final PasswordEncoder encoder;

    public RegistrationController(UserRepository users, ScribeProfileRepository profiles, PasswordEncoder encoder) {
        this.users = users;
        this.profiles = profiles;
        this.encoder = encoder;
    }

    public record Signup(@NotBlank @Size(max=80) String name,
                         @Pattern(regexp="[a-zA-Z0-9_-]{3,40}") String handle,
                         @Email @Size(max=160) String email,
                         @NotBlank @Size(min=10,max=72) String password,
                         @NotBlank @Pattern(regexp="EXAMINEE|SCRIBE") String role,
                         @Min(1) @Max(16) Integer grade, @Past LocalDate birth,
                         @Size(max=120) String area, @Size(max=160) String languages,
                         @Size(max=180) String institution, @Size(max=240) String subjects) {}

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String,String> register(@Valid @RequestBody Signup input) {
        String resolvedEmail;
        if (input.email() != null && !input.email().isBlank()) {
            resolvedEmail = input.email().trim().toLowerCase(Locale.ROOT);
        } else if (input.handle() != null && !input.handle().isBlank()) {
            resolvedEmail = input.handle().trim().toLowerCase(Locale.ROOT) + "@shrutisathi.demo";
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_EMAIL", "A valid email address is required.");
        }
        if (users.findByEmailIgnoreCase(resolvedEmail).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN",
                    "This email address is already registered. Please sign in or use another email.");
        }
        UserRole role = UserRole.valueOf(input.role());
        if (role == UserRole.SCRIBE && (input.grade()==null || input.birth()==null
                || java.util.stream.Stream.of(input.area(),input.languages(),input.institution(),input.subjects())
                .anyMatch(s -> s==null || s.isBlank()))) {
            throw new ApiException(HttpStatus.BAD_REQUEST,"INCOMPLETE_PROFILE","Complete your scribe profile.");
        }
        if (input.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(HttpStatus.BAD_REQUEST,"PASSWORD_LENGTH","Password exceeds 72 bytes.");
        }
        var user = users.save(new User(input.name().strip(),resolvedEmail,encoder.encode(input.password()),null,role,false,false));
        if (role == UserRole.SCRIBE) {
            profiles.save(new ScribeProfile(user,"Class "+input.grade(),input.grade(),input.institution().strip(),
                    input.languages().strip(),input.subjects().strip(),input.area().strip(),input.birth(),
                    "Designated guardian","Masked","Open schedule",0,0,"PENDING"));
        }
        return Map.of("email",resolvedEmail);
    }
}
