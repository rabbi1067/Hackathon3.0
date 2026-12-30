package bd.shrutisathi.common.web;

import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.policies.EligibilityPolicyService;
import bd.shrutisathi.scribes.ScribeProfileRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/public")
public class PublicController {

    private final EligibilityPolicyService policyService;
    private final ScribeProfileRepository scribeProfileRepository;
    private final ExaminationRequestRepository requestRepository;

    public PublicController(EligibilityPolicyService policyService,
                            ScribeProfileRepository scribeProfileRepository,
                            ExaminationRequestRepository requestRepository) {
        this.policyService = policyService;
        this.scribeProfileRepository = scribeProfileRepository;
        this.requestRepository = requestRepository;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        var active = policyService.getActivePolicyVersion();
        return Map.of(
                "project", "ShrutiSathi",
                "domain", "Domain B — UN SDG 10, Target 10.2",
                "activePolicyVersion", active.getVersionLabel(),
                "demoScribesAvailable", scribeProfileRepository.findByActiveTrue().size(),
                "approved", requestRepository.countByStatus("APPROVED"),
                "demoRequestsTracked", requestRepository.count(),
                "dataNotice", "All metrics reflect synthetic demonstration data only."
        );
    }
}
