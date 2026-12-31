package bd.shrutisathi.policies;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/policies")
public class PolicyController {

    private final EligibilityPolicyService policyService;

    public PolicyController(EligibilityPolicyService policyService) {
        this.policyService = policyService;
    }

    public record SimulateRequest(
            @NotBlank String examLevel,
            @Min(1) @Max(20) int candidateGradeLevel,
            @Min(15) @Max(600) int examDurationMinutes
    ) {}

    @GetMapping("/active")
    public Map<String, Object> activePolicy() {
        PolicyVersion pv = policyService.getActivePolicyVersion();
        List<Map<String, Object>> rules = policyService.getActiveRules().stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("examLevel", r.getExamLevel());
            m.put("maxScribeGrade", r.getMaxScribeGrade());
            m.put("extraTimePerHourMinutes", r.getExtraTimePerHourMinutes());
            m.put("minimumExtraTimeMinutes", r.getMinimumExtraTimeMinutes());
            m.put("maxNominations", r.getMaxNominations());
            m.put("readinessDaysBefore", r.getReadinessDaysBefore());
            m.put("ruleStatus", EligibilityPolicyService.resolveRuleStatus(pv, r));
            m.put("declaredRuleStatus", r.getRuleStatus());
            m.put("explanationBn", r.getExplanationBn());
            m.put("explanationEn", r.getExplanationEn());
            return m;
        }).toList();

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("versionLabel", pv.getVersionLabel());
        resp.put("title", pv.getTitle());
        resp.put("sourceUrl", pv.getSourceUrl());
        resp.put("effectiveFrom", pv.getEffectiveFrom().toString());
        resp.put("effectiveTo", pv.getEffectiveTo() != null ? pv.getEffectiveTo().toString() : null);
        resp.put("approvedBy", pv.getApprovedBy());
        resp.put("demoPolicy", pv.isDemoPolicy());
        resp.put("notes", pv.getNotes());
        resp.put("rules", rules);
        return resp;
    }

    @PostMapping("/simulate")
    public PolicyEvaluationResult simulate(@Valid @RequestBody SimulateRequest req) {
        PolicyVersion pv = policyService.getActivePolicyVersion();
        return policyService.evaluateCandidate(pv, req.examLevel().trim(), req.candidateGradeLevel(), req.examDurationMinutes());
    }
}
