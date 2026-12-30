package bd.shrutisathi.matching;

import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.safeguarding.GuardianConsentService;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@org.springframework.transaction.annotation.Transactional
@RestController
@RequestMapping("/api/v1/matches")
public class MatchController {

    private final ScribeMatchingService matchingService;
    private final ScribeMatchRepository matchRepository;
    private final GuardianConsentService consentService;
    private final UserRepository userRepository;

    public MatchController(ScribeMatchingService matchingService,
                           ScribeMatchRepository matchRepository,
                           GuardianConsentService consentService,
                           UserRepository userRepository) {
        this.matchingService = matchingService;
        this.matchRepository = matchRepository;
        this.consentService = consentService;
        this.userRepository = userRepository;
    }

    public record WithdrawDto(String reason) {}

    @PostMapping("/{id}/accept")
    public Map<String, Object> accept(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        ScribeMatch m = matchingService.acceptMatch(id, actor);
        return Map.of("id", m.getId(), "status", m.getStatus(), "slotType", m.getSlotType());
    }

    @PostMapping("/{id}/withdraw")
    public Map<String, Object> withdraw(@PathVariable UUID id, @RequestBody(required = false) WithdrawDto dto) {
        User actor = CurrentUserResolver.require(userRepository);
        return matchingService.withdrawAndPromote(id, dto != null ? dto.reason() : "Withdrawn", actor);
    }

    @PostMapping("/{id}/consent-link")
    public Map<String, Object> createConsentLink(@PathVariable UUID id) {
        User actor = CurrentUserResolver.require(userRepository);
        ScribeMatch m = matchRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found."));
        boolean isAdmin = actor.getRole() == bd.shrutisathi.users.UserRole.ADMIN;
        if (!isAdmin && !actor.getId().equals(m.getRequest().getExaminee().getId())
                && !actor.getId().equals(m.getScribe().getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only participants can request consent.");
        }
        if (!m.isSafeguardingRequired() || m.isSafeguardingCleared()
                || !java.util.Set.of("NOMINATED", "ACCEPTED").contains(m.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,"INVALID_STATE","Consent is not required for this assignment.");
        }
        // The raw token/link is revealed ONLY to an admin as the clearly
        // labelled simulated guardian SMS; examinee/scribe get status only.
        return isAdmin
                ? consentService.issueSimulatedGuardianSmsLinkForAdmin(m)
                : consentService.createConsentLink(m);
    }
}
