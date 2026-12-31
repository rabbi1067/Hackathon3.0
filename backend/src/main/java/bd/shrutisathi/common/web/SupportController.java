package bd.shrutisathi.common.web;

import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.scribes.*;
import bd.shrutisathi.users.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
@Transactional
public class SupportController {
    private final UserRepository users;
    private final ReportRepository reports;
    private final ScribeProfileRepository profiles;

    public SupportController(UserRepository users, ReportRepository reports, ScribeProfileRepository profiles) {
        this.users = users;
        this.reports = reports;
        this.profiles = profiles;
    }

    public record Feedback(@NotNull @Pattern(regexp="SAFETY|ACCESS|FEEDBACK|SCRIBE_SUPPORT|ATTENDANCE") String category,
                           @NotBlank @Size(max=1200) String description) {}
    public record Window(Instant from, Instant until) {}
    public record Review(@NotNull Boolean active, @NotNull Boolean verified) {}

    @PostMapping("/reports")
    public UUID report(@Valid @RequestBody Feedback body) {
        var report = new IssueReport();
        report.reporter = CurrentUserResolver.require(users).getId();
        report.category = body.category();
        report.description = body.description().trim();
        return reports.save(report).id;
    }

    @GetMapping("/reports")
    public List<Map<String,Object>> inbox() {
        var user = CurrentUserResolver.require(users);
        var rows = user.getRole() == UserRole.ADMIN ? reports.findAllByOrderByCreatedDesc()
                : reports.findByReporterOrderByCreatedDesc(user.getId());
        return rows.stream().map(r -> Map.<String,Object>of("id",r.id,"category",r.category,
                "description",r.description,"status",r.status,"created",r.created)).toList();
    }

    @PostMapping("/admin/reports/{id}/resolve")
    public Map<String,String> resolve(@PathVariable UUID id) {
        var report = reports.findById(id).orElseThrow(SupportController::missing);
        report.status = "RESOLVED";
        return Map.of("status",report.status);
    }

    private static ApiException missing() {
        return new ApiException(HttpStatus.NOT_FOUND,"NOT_FOUND","No matching record.");
    }

    @GetMapping("/admin/scribes")
    public List<Map<String,Object>> roster() {
        return profiles.findAll().stream().map(p -> Map.<String,Object>of("id",p.getUser().getId(),
                "name",p.getUser().getFullName(),"institution",p.getInstitution(),"active",p.isActive(),
                "verified","VERIFIED".equals(p.getVerificationStatus()))).toList();
    }

    @PostMapping("/admin/scribes/{id}")
    public Review review(@PathVariable UUID id,@Valid @RequestBody Review review) {
        var profile = profiles.lockProfile(id).orElseThrow(SupportController::missing);
        if (profile.getUser().isDemoAccount()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "DEMO_ACCOUNT_PROTECTED",
                    "Seeded demo accounts cannot be edited, re-roled, blocked, or deleted.");
        }
        profile.setActive(review.active());
        profile.verify(review.verified());
        return review;
    }

    private ScribeProfile ownProfile() {
        var user = CurrentUserResolver.require(users);
        if (user.getRole()!=UserRole.SCRIBE) {
            throw new ApiException(HttpStatus.FORBIDDEN,"SCRIBE_ONLY","Scribe account required.");
        }
        return profiles.lockProfile(user.getId()).orElseThrow(SupportController::missing);
    }

    @GetMapping("/scribe/availability")
    public Window schedule() {
        var profile = ownProfile();
        return new Window(profile.getAvailableFrom(),profile.getAvailableUntil());
    }

    @PostMapping("/scribe/availability")
    public Window update(@RequestBody Window window) {
        if ((window.from()==null)!=(window.until()==null)
                || window.from()!=null && !window.from().isBefore(window.until())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,"INVALID_WINDOW","Choose a start before the end.");
        }
        ownProfile().schedule(window.from(),window.until());
        return window;
    }
}
