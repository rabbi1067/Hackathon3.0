package bd.shrutisathi.safeguarding;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.common.security.TokenHasher;
import bd.shrutisathi.matching.ScribeMatch;
import bd.shrutisathi.matching.ScribeMatchRepository;
import bd.shrutisathi.notifications.NotificationService;
import bd.shrutisathi.readiness.ReadinessTrackerService;
import bd.shrutisathi.scribes.ScribeProfile;
import bd.shrutisathi.scribes.ScribeProfileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

@Service
public class GuardianConsentService {

    private final GuardianConsentRepository consentRepository;
    private final ScribeMatchRepository matchRepository;
    private final ScribeProfileRepository scribeProfileRepository;
    private final NotificationService notificationService;
    private final ReadinessTrackerService readinessTrackerService;
    private final AuditService auditService;
    private final String publicBaseUrl;

    public GuardianConsentService(GuardianConsentRepository consentRepository,
                                  ScribeMatchRepository matchRepository,
                                  ScribeProfileRepository scribeProfileRepository,
                                  NotificationService notificationService,
                                  ReadinessTrackerService readinessTrackerService,
                                  AuditService auditService,
                                  @Value("${app.public-base-url:http://localhost:3000}") String publicBaseUrl) {
        this.consentRepository = consentRepository;
        this.matchRepository = matchRepository;
        this.scribeProfileRepository = scribeProfileRepository;
        this.notificationService = notificationService;
        this.readinessTrackerService = readinessTrackerService;
        this.auditService = auditService;
        this.publicBaseUrl = publicBaseUrl;
    }

    @Transactional
    public Map<String, Object> createConsentLink(ScribeMatch match) {
        String rawToken = TokenHasher.generateOpaqueToken(24);
        String tokenHash = TokenHasher.sha256Hex(rawToken);

        ScribeProfile profile = scribeProfileRepository.findByUserId(match.getScribe().getId()).orElse(null);
        String guardianName = profile != null && profile.getGuardianName() != null
                ? profile.getGuardianName() : "Designated Guardian (Demo)";
        String guardianPhone = profile != null ? profile.getGuardianPhoneMasked() : "+88017****0000";

        GuardianConsent consent = consentRepository.findByMatchId(match.getId()).orElseGet(GuardianConsent::new);
        consent.setMatch(match);
        consent.setScribe(match.getScribe());
        consent.setGuardianName(guardianName);
        consent.setGuardianPhoneMasked(guardianPhone);
        consent.setTokenHash(tokenHash);
        consent.setStatus("PENDING");
        consent.setExpiresAt(Instant.now().plus(Duration.ofHours(72)));

        String url = publicBaseUrl + "/consent/" + rawToken;
        String smsNotice = notificationService.sendSimulated(
                "SMS",
                guardianName + " (" + guardianPhone + ")",
                "Platform safeguarding consent requested for exam support. Link: " + url
        );
        consent.setSimulatedSmsNotice(smsNotice);
        consentRepository.save(consent);

        auditService.record(null, "GUARDIAN_CONSENT_LINK_CREATED", "ScribeMatch",
                match.getId().toString(), "Safeguarding consent token issued (hashed in DB)");

        return Map.of(
                "consentId", consent.getId(),
                "status", consent.getStatus(),
                "expiresAt", consent.getExpiresAt().toString(),
                "consentUrl", url,
                "token", rawToken,
                "simulatedSmsNotice", smsNotice,
                "disclaimer", "Platform safeguarding practice (simulated SMS in demo mode — not a legal determination)."
        );
    }

    // Not readOnly: an expired token transitions the consent to EXPIRED here.
    @Transactional
    public Map<String, Object> inspectToken(String rawToken) {
        String hash = TokenHasher.sha256Hex(rawToken);
        GuardianConsent consent = consentRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CONSENT_NOT_FOUND", "Consent link is invalid or expired."));

        if (Instant.now().isAfter(consent.getExpiresAt())) {
            consent.setStatus("EXPIRED");
            consentRepository.save(consent);
            throw new ApiException(HttpStatus.GONE, "CONSENT_EXPIRED", "This consent link has expired.");
        }

        return Map.of(
                "status", consent.getStatus(),
                "guardianName", consent.getGuardianName(),
                "examName", consent.getMatch().getRequest().getExamName(),
                "centreName", consent.getMatch().getRequest().getCentreName(),
                "chaperoneName", consent.getMatch().getChaperoneName() != null ? consent.getMatch().getChaperoneName() : "Named Adult Supervisor (Pending)",
                "expiresAt", consent.getExpiresAt().toString(),
                "simulatedNotice", "Demo safeguarding acknowledgement workflow (no real SMS or statutory signature)."
        );
    }

    @Transactional
    public Map<String, Object> submitConsent(String rawToken, boolean approved, String signatureNote) {
        String hash = TokenHasher.sha256Hex(rawToken);
        GuardianConsent consent = consentRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CONSENT_NOT_FOUND", "Consent link is invalid or expired."));

        if (Instant.now().isAfter(consent.getExpiresAt())) {
            consent.setStatus("EXPIRED");
            consentRepository.save(consent);
            throw new ApiException(HttpStatus.GONE, "CONSENT_EXPIRED", "This consent link has expired.");
        }
        if (consent.getAttempts() >= consent.getMaxAttempts()) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ATTEMPTS_EXCEEDED", "Maximum consent verification attempts exceeded.");
        }

        consent.incrementAttempts();
        if (!"PENDING".equals(consent.getStatus()) ||
                !java.util.Set.of("NOMINATED","ACCEPTED").contains(consent.getMatch().getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "CONSENT_CLOSED", "This consent request is closed.");
        }
        consent.setStatus(approved ? "APPROVED" : "REJECTED");
        consent.setSignedAt(Instant.now());
        consent.setSignatureNote(signatureNote != null ? signatureNote.trim() : (approved ? "Acknowledged" : "Declined"));
        consentRepository.save(consent);

        ScribeMatch match = consent.getMatch();
        match.setSafeguardingCleared(approved);
        matchRepository.save(match);

        if (approved && "PRIMARY".equals(match.getSlotType())) {
            readinessTrackerService.markCompleted(match.getRequest().getId(), "GUARDIAN_CONSENT",
                    "Guardian acknowledgement recorded (platform safeguard)");
        } else if (!approved && "PRIMARY".equals(match.getSlotType())) {
            readinessTrackerService.markAtRisk(match.getRequest().getId(), "GUARDIAN_CONSENT",
                    "Guardian declined consent; backup required");
        }

        auditService.record(null, approved ? "GUARDIAN_CONSENT_APPROVED" : "GUARDIAN_CONSENT_DECLINED",
                "GuardianConsent", consent.getId().toString(), "Safeguarding status updated");

        return Map.of(
                "status", consent.getStatus(),
                "safeguardingCleared", match.isSafeguardingCleared(),
                "signedAt", consent.getSignedAt().toString()
        );
    }
}
