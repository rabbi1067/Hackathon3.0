package bd.shrutisathi.scribes;

import bd.shrutisathi.auth.CurrentUserResolver;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.users.User;
import bd.shrutisathi.users.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/scribe")
public class ScribePortalController {

    private final ScribeProfileRepository profileRepository;
    private final ScribeMatchRepository matchRepository;
    private final UserRepository userRepository;

    public ScribePortalController(ScribeProfileRepository profileRepository,
                                  ScribeMatchRepository matchRepository,
                                  UserRepository userRepository) {
        this.profileRepository = profileRepository;
        this.matchRepository = matchRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/assignments")
    public Map<String, Object> myAssignments() {
        User scribe = CurrentUserResolver.require(userRepository);
        ScribeProfile profile = profileRepository.findByUserId(scribe.getId()).orElse(null);

        List<Map<String, Object>> assignments = matchRepository.findByScribeIdOrderByCreatedAtDesc(scribe.getId()).stream()
                .map(m -> {
                    Map<String, Object> map = new LinkedHashMap<>();
                    map.put("matchId", m.getId());
                    map.put("requestId", m.getRequest().getId());
                    map.put("examName", m.getRequest().getExamName());
                    map.put("examLevel", m.getRequest().getExamLevel());
                    map.put("subject", m.getRequest().getSubject());
                    map.put("centreName", m.getRequest().getCentreName());
                    map.put("examStartsAt", m.getRequest().getExamStartsAt().toString());
                    map.put("durationMinutes", m.getRequest().getDurationMinutes());
                    map.put("extraTimeMinutes", m.getRequest().getExtraTimeMinutes());
                    map.put("slotType", m.getSlotType());
                    map.put("status", m.getStatus());
                    map.put("safeguardingRequired", m.isSafeguardingRequired());
                    map.put("safeguardingCleared", m.isSafeguardingCleared());
                    map.put("chaperoneName", m.getChaperoneName() != null ? m.getChaperoneName() : "");
                    map.put("authorityDecision", m.getAuthorityDecision());
                    return map;
                }).toList();

        Map<String, Object> resp = new LinkedHashMap<>();
        if (profile != null) {
            resp.put("profile", Map.of(
                    "academicLevel", profile.getAcademicLevel(),
                    "gradeLevel", profile.getGradeLevel(),
                    "institution", profile.getInstitution(),
                    "serviceArea", profile.getServiceArea(),
                    "languages", profile.getLanguages(),
                    "verificationStatus", profile.getVerificationStatus(),
                    "reliabilityScore", profile.getReliabilityScore(),
                    "completedExams", profile.getCompletedExams()
            ));
        }
        resp.put("assignments", assignments);
        return resp;
    }
}
