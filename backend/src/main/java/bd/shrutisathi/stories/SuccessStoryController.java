package bd.shrutisathi.stories;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
public class SuccessStoryController {

    private static final Set<String> ALLOWED_ACCENTS = Set.of("FOREST", "MINT", "MARIGOLD");

    private final SuccessStoryRepository storyRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public SuccessStoryController(SuccessStoryRepository storyRepository,
                                  UserRepository userRepository,
                                  AuditService auditService) {
        this.storyRepository = storyRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    public record CreateStoryRequest(
            @NotBlank @Size(min = 1, max = 4) String initials,
            @NotBlank @Size(min = 2, max = 64) String badge,
            @NotBlank @Size(min = 10, max = 500) String quote,
            @NotBlank @Size(min = 2, max = 160) String authorMeta,
            @Size(max = 32) String accent,
            Boolean published,
            Boolean synthetic,
            Integer sortOrder
    ) {}

    public record UpdateStoryRequest(
            @Size(min = 1, max = 4) String initials,
            @Size(min = 2, max = 64) String badge,
            @Size(min = 10, max = 500) String quote,
            @Size(min = 2, max = 160) String authorMeta,
            @Size(max = 32) String accent,
            Boolean published,
            Boolean synthetic,
            Integer sortOrder
    ) {}

    @GetMapping("/api/v1/public/stories")
    public List<Map<String, Object>> listPublished() {
        return storyRepository.findByPublishedTrueOrderBySortOrderAscCreatedAtDesc()
                .stream().map(this::toDto).toList();
    }

    @GetMapping("/api/v1/admin/stories")
    public List<Map<String, Object>> listAllForAdmin() {
        CurrentUserResolver.require(userRepository);
        return storyRepository.findAllByOrderBySortOrderAscCreatedAtDesc()
                .stream().map(this::toDto).toList();
    }

    @PostMapping("/api/v1/admin/stories")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> create(@Valid @RequestBody CreateStoryRequest dto) {
        User admin = CurrentUserResolver.require(userRepository);
        String accent = normalizeAccent(dto.accent());
        SuccessStory story = storyRepository.save(new SuccessStory(
                dto.initials().trim().toUpperCase(),
                dto.badge().trim(),
                dto.quote().trim(),
                dto.authorMeta().trim(),
                accent,
                dto.published() == null || dto.published(),
                dto.synthetic() == null || dto.synthetic(),
                dto.sortOrder() == null ? 0 : Math.max(0, Math.min(999, dto.sortOrder()))
        ));
        auditService.record(admin, "ADMIN_STORY_CREATED", "SuccessStory", story.getId().toString(),
                "Published story created: " + story.getBadge());
        return toDto(story);
    }

    @PatchMapping("/api/v1/admin/stories/{id}")
    @Transactional
    public Map<String, Object> update(@PathVariable UUID id, @Valid @RequestBody UpdateStoryRequest dto) {
        User admin = CurrentUserResolver.require(userRepository);
        SuccessStory story = storyRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "STORY_NOT_FOUND", "Success story not found."));
        if (dto.initials() != null && !dto.initials().isBlank()) story.setInitials(dto.initials().trim().toUpperCase());
        if (dto.badge() != null && !dto.badge().isBlank()) story.setBadge(dto.badge().trim());
        if (dto.quote() != null && !dto.quote().isBlank()) story.setQuote(dto.quote().trim());
        if (dto.authorMeta() != null && !dto.authorMeta().isBlank()) story.setAuthorMeta(dto.authorMeta().trim());
        if (dto.accent() != null && !dto.accent().isBlank()) story.setAccent(normalizeAccent(dto.accent()));
        if (dto.published() != null) story.setPublished(dto.published());
        if (dto.synthetic() != null) story.setSynthetic(dto.synthetic());
        if (dto.sortOrder() != null) story.setSortOrder(Math.max(0, Math.min(999, dto.sortOrder())));
        story = storyRepository.save(story);
        auditService.record(admin, "ADMIN_STORY_UPDATED", "SuccessStory", story.getId().toString(),
                "Story updated (published=" + story.isPublished() + "): " + story.getBadge());
        return toDto(story);
    }

    @DeleteMapping("/api/v1/admin/stories/{id}")
    @Transactional
    public Map<String, Object> delete(@PathVariable UUID id) {
        User admin = CurrentUserResolver.require(userRepository);
        SuccessStory story = storyRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "STORY_NOT_FOUND", "Success story not found."));
        storyRepository.delete(story);
        auditService.record(admin, "ADMIN_STORY_DELETED", "SuccessStory", id.toString(),
                "Story deleted: " + story.getBadge());
        return Map.of("deleted", true, "id", id.toString());
    }

    private String normalizeAccent(String raw) {
        if (raw == null || raw.isBlank()) return "FOREST";
        String candidate = raw.trim().toUpperCase();
        return ALLOWED_ACCENTS.contains(candidate) ? candidate : "FOREST";
    }

    private Map<String, Object> toDto(SuccessStory s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("initials", s.getInitials());
        m.put("badge", s.getBadge());
        m.put("quote", s.getQuote());
        m.put("authorMeta", s.getAuthorMeta());
        m.put("accent", s.getAccent());
        m.put("published", s.isPublished());
        m.put("synthetic", s.isSynthetic());
        m.put("sortOrder", s.getSortOrder());
        m.put("createdAt", s.getCreatedAt().toString());
        return m;
    }
}
