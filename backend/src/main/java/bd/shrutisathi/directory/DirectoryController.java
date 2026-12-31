package bd.shrutisathi.directory;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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
public class DirectoryController {

    private static final Set<String> ALLOWED_LEVELS = Set.of("ALL", "JSC", "SSC", "HSC", "UNIVERSITY");

    private final ExamCentreRepository centreRepository;
    private final ExamNoticeRepository noticeRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public DirectoryController(ExamCentreRepository centreRepository,
                               ExamNoticeRepository noticeRepository,
                               UserRepository userRepository,
                               AuditService auditService) {
        this.centreRepository = centreRepository;
        this.noticeRepository = noticeRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    public record CreateCentreRequest(
            @NotBlank @Size(min = 2, max = 160) String name,
            @NotBlank @Size(min = 2, max = 120) String area,
            @Min(1) @Max(5000) Integer seats,
            Boolean ramp,
            Boolean lift,
            Boolean quietRoom,
            Boolean largePrint,
            Boolean verified
    ) {}

    public record UpdateCentreRequest(
            @Size(min = 2, max = 160) String name,
            @Size(min = 2, max = 120) String area,
            @Min(1) @Max(5000) Integer seats,
            Boolean ramp,
            Boolean lift,
            Boolean quietRoom,
            Boolean largePrint,
            Boolean verified
    ) {}

    public record CreateNoticeRequest(
            @NotBlank @Size(min = 3, max = 180) String title,
            @NotBlank @Size(min = 5, max = 2000) String body,
            @Size(max = 32) String examLevel,
            Boolean published
    ) {}

    public record UpdateNoticeRequest(
            @Size(min = 3, max = 180) String title,
            @Size(min = 5, max = 2000) String body,
            @Size(max = 32) String examLevel,
            Boolean published
    ) {}

    // ---- Public read endpoints (shared across all roles) ----

    @GetMapping("/api/v1/public/centres")
    public List<Map<String, Object>> listPublicCentres() {
        return centreRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toCentreDto).toList();
    }

    @GetMapping("/api/v1/public/notices")
    public List<Map<String, Object>> listPublicNotices() {
        return noticeRepository.findByPublishedTrueOrderByCreatedAtDesc().stream().map(this::toNoticeDto).toList();
    }

    // ---- Admin-only Centre CRUD ----

    @GetMapping("/api/v1/admin/centres")
    public List<Map<String, Object>> listAdminCentres() {
        CurrentUserResolver.require(userRepository);
        return centreRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toCentreDto).toList();
    }

    @PostMapping("/api/v1/admin/centres")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createCentre(@Valid @RequestBody CreateCentreRequest dto) {
        User admin = CurrentUserResolver.require(userRepository);
        ExamCentre c = centreRepository.save(new ExamCentre(
                dto.name().trim(),
                dto.area().trim(),
                dto.seats() == null ? 20 : dto.seats(),
                Boolean.TRUE.equals(dto.ramp()),
                Boolean.TRUE.equals(dto.lift()),
                Boolean.TRUE.equals(dto.quietRoom()),
                Boolean.TRUE.equals(dto.largePrint()),
                dto.verified() == null || dto.verified()
        ));
        auditService.record(admin, "ADMIN_CENTRE_CREATED", "ExamCentre", c.getId().toString(),
                "Exam centre added: " + c.getName());
        return toCentreDto(c);
    }

    @PatchMapping("/api/v1/admin/centres/{id}")
    @Transactional
    public Map<String, Object> updateCentre(@PathVariable UUID id, @Valid @RequestBody UpdateCentreRequest dto) {
        User admin = CurrentUserResolver.require(userRepository);
        ExamCentre c = centreRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CENTRE_NOT_FOUND", "Exam centre not found."));
        if (dto.name() != null && !dto.name().isBlank()) c.setName(dto.name().trim());
        if (dto.area() != null && !dto.area().isBlank()) c.setArea(dto.area().trim());
        if (dto.seats() != null) c.setSeats(dto.seats());
        if (dto.ramp() != null) c.setRamp(dto.ramp());
        if (dto.lift() != null) c.setLift(dto.lift());
        if (dto.quietRoom() != null) c.setQuietRoom(dto.quietRoom());
        if (dto.largePrint() != null) c.setLargePrint(dto.largePrint());
        if (dto.verified() != null) c.setVerified(dto.verified());
        c = centreRepository.save(c);
        auditService.record(admin, "ADMIN_CENTRE_UPDATED", "ExamCentre", c.getId().toString(),
                "Exam centre updated: " + c.getName());
        return toCentreDto(c);
    }

    @DeleteMapping("/api/v1/admin/centres/{id}")
    @Transactional
    public Map<String, Object> deleteCentre(@PathVariable UUID id) {
        User admin = CurrentUserResolver.require(userRepository);
        ExamCentre c = centreRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CENTRE_NOT_FOUND", "Exam centre not found."));
        centreRepository.delete(c);
        auditService.record(admin, "ADMIN_CENTRE_DELETED", "ExamCentre", id.toString(),
                "Exam centre deleted: " + c.getName());
        return Map.of("deleted", true, "id", id.toString());
    }

    // ---- Admin-only Notice CRUD ----

    @GetMapping("/api/v1/admin/notices")
    public List<Map<String, Object>> listAdminNotices() {
        CurrentUserResolver.require(userRepository);
        return noticeRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toNoticeDto).toList();
    }

    @PostMapping("/api/v1/admin/notices")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createNotice(@Valid @RequestBody CreateNoticeRequest dto) {
        User admin = CurrentUserResolver.require(userRepository);
        ExamNotice n = noticeRepository.save(new ExamNotice(
                dto.title().trim(),
                dto.body().trim(),
                normalizeLevel(dto.examLevel()),
                dto.published() == null || dto.published()
        ));
        auditService.record(admin, "ADMIN_NOTICE_CREATED", "ExamNotice", n.getId().toString(),
                "Exam notice created: " + n.getTitle());
        return toNoticeDto(n);
    }

    @PatchMapping("/api/v1/admin/notices/{id}")
    @Transactional
    public Map<String, Object> updateNotice(@PathVariable UUID id, @Valid @RequestBody UpdateNoticeRequest dto) {
        User admin = CurrentUserResolver.require(userRepository);
        ExamNotice n = noticeRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOTICE_NOT_FOUND", "Exam notice not found."));
        if (dto.title() != null && !dto.title().isBlank()) n.setTitle(dto.title().trim());
        if (dto.body() != null && !dto.body().isBlank()) n.setBody(dto.body().trim());
        if (dto.examLevel() != null && !dto.examLevel().isBlank()) n.setExamLevel(normalizeLevel(dto.examLevel()));
        if (dto.published() != null) n.setPublished(dto.published());
        n = noticeRepository.save(n);
        auditService.record(admin, "ADMIN_NOTICE_UPDATED", "ExamNotice", n.getId().toString(),
                "Exam notice updated (published=" + n.isPublished() + "): " + n.getTitle());
        return toNoticeDto(n);
    }

    @DeleteMapping("/api/v1/admin/notices/{id}")
    @Transactional
    public Map<String, Object> deleteNotice(@PathVariable UUID id) {
        User admin = CurrentUserResolver.require(userRepository);
        ExamNotice n = noticeRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOTICE_NOT_FOUND", "Exam notice not found."));
        noticeRepository.delete(n);
        auditService.record(admin, "ADMIN_NOTICE_DELETED", "ExamNotice", id.toString(),
                "Exam notice deleted: " + n.getTitle());
        return Map.of("deleted", true, "id", id.toString());
    }

    private String normalizeLevel(String raw) {
        if (raw == null || raw.isBlank()) return "ALL";
        String up = raw.trim().toUpperCase();
        return ALLOWED_LEVELS.contains(up) ? up : "ALL";
    }

    private Map<String, Object> toCentreDto(ExamCentre c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("name", c.getName());
        m.put("area", c.getArea());
        m.put("seats", c.getSeats());
        m.put("ramp", c.isRamp());
        m.put("lift", c.isLift());
        m.put("quietRoom", c.isQuietRoom());
        m.put("largePrint", c.isLargePrint());
        m.put("verified", c.isVerified());
        m.put("createdAt", c.getCreatedAt().toString());
        return m;
    }

    private Map<String, Object> toNoticeDto(ExamNotice n) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", n.getId());
        m.put("title", n.getTitle());
        m.put("body", n.getBody());
        m.put("examLevel", n.getExamLevel());
        m.put("published", n.isPublished());
        m.put("createdAt", n.getCreatedAt().toString());
        return m;
    }
}
