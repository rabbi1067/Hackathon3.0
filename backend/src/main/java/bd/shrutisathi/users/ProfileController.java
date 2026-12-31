package bd.shrutisathi.users;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.common.security.ClientIpResolver;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Self-service profile management for the currently authenticated user.
 * Super Admin cannot edit another member's personal profile; users own their own name/avatar.
 * Email remains strictly immutable.
 */
@RestController
@RequestMapping("/api/v1/users/profile")
public class ProfileController {

    private static final int MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB decoded image
    private static final int MAX_AVATAR_DATA_URL_LENGTH = 7_200_000; // ~5 MB base64 image + header

    private final UserRepository userRepository;
    private final AuditService auditService;
    private final ClientIpResolver clientIpResolver;

    public ProfileController(UserRepository userRepository, AuditService auditService,
                             ClientIpResolver clientIpResolver) {
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.clientIpResolver = clientIpResolver;
    }

    public record UpdateProfileDto(@NotBlank @Size(min = 2, max = 120) String fullName, @Size(max = 32) String phoneMasked) {}
    public record UpdateAvatarDto(@NotBlank String dataUrl) {}

    @GetMapping
    public Map<String, Object> getProfile() {
        User user = CurrentUserResolver.require(userRepository);
        return toDto(user);
    }

    @PatchMapping
    @Transactional
    public Map<String, Object> updateProfile(@Valid @RequestBody UpdateProfileDto dto, HttpServletRequest request) {
        User user = CurrentUserResolver.require(userRepository);
        requireNotDemoAccount(user);
        user.setFullName(dto.fullName().trim());
        if (dto.phoneMasked() != null) {
            user.setPhoneMasked(dto.phoneMasked().trim());
        }
        user = userRepository.save(user);
        auditService.record(user, "PROFILE_UPDATED", "User", user.getId().toString(),
                "Updated own display name/phone (email immutable)", clientIpResolver.resolve(request));
        return toDto(user);
    }

    @PostMapping("/avatar")
    @Transactional
    public Map<String, Object> uploadAvatar(@Valid @RequestBody UpdateAvatarDto dto, HttpServletRequest request) {
        User user = CurrentUserResolver.require(userRepository);
        requireNotDemoAccount(user);
        String url = dto.dataUrl().trim();
        boolean validMime = url.startsWith("data:image/png;base64,")
                || url.startsWith("data:image/jpeg;base64,")
                || url.startsWith("data:image/webp;base64,");
        if (!validMime || url.length() > MAX_AVATAR_DATA_URL_LENGTH || !validImage(url)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AVATAR",
                    "Profile photo must be a PNG, JPEG, or WebP image under 5 MB.");
        }
        user.setAvatarUrl(url);
        user = userRepository.save(user);
        auditService.record(user, "PROFILE_AVATAR_UPDATED", "User", user.getId().toString(),
                "Updated own profile photo", clientIpResolver.resolve(request));
        return toDto(user);
    }

    @DeleteMapping("/avatar")
    @Transactional
    public Map<String, Object> removeAvatar(HttpServletRequest request) {
        User user = CurrentUserResolver.require(userRepository);
        requireNotDemoAccount(user);
        user.setAvatarUrl(null);
        user = userRepository.save(user);
        auditService.record(user, "PROFILE_AVATAR_REMOVED", "User", user.getId().toString(),
                "Removed own profile photo", clientIpResolver.resolve(request));
        return toDto(user);
    }

    /** Seeded demo accounts are shared by every visitor: read-only profile. */
    private static void requireNotDemoAccount(User user) {
        if (user.isDemoAccount()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "DEMO_ACCOUNT_PROTECTED",
                    "Seeded demo accounts are shared and cannot be edited. Register your own account to change profile details.");
        }
    }

    private Map<String, Object> toDto(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("fullName", u.getFullName());
        m.put("email", u.getEmail());
        m.put("phoneMasked", u.getPhoneMasked() != null ? u.getPhoneMasked() : "");
        m.put("role", u.getRole().name());
        m.put("verified", u.isVerified());
        m.put("avatarUrl", u.getAvatarUrl() != null ? u.getAvatarUrl() : "");
        m.put("demoAccount", u.isDemoAccount());
        return m;
    }

    private static boolean validImage(String url) {
        try {
            byte[] bytes = java.util.Base64.getDecoder().decode(url.substring(url.indexOf(',')+1));
            if (bytes.length < 20 || bytes.length > MAX_AVATAR_BYTES) return false;
            var header = java.util.HexFormat.of().formatHex(bytes,0,16);
            if (url.startsWith("data:image/png;")) return header.startsWith("89504e470d0a1a0a0000000d49484452");
            if (url.startsWith("data:image/jpeg;")) return header.startsWith("ffd8ff")
                    && bytes[bytes.length-2]==(byte)0xff && bytes[bytes.length-1]==(byte)0xd9;
            return header.startsWith("52494646") && header.substring(16).startsWith("57454250565038")
                    && java.nio.ByteBuffer.wrap(bytes).order(java.nio.ByteOrder.LITTLE_ENDIAN).getInt(4)==bytes.length-8;
        } catch (IllegalArgumentException malformed) {
            return false;
        }
    }
}
