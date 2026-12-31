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

    /**
     * Reuse an existing consent without rotating or revealing its token.
     * The raw token / consent URL must never reach the examinee or the scribe:
     * only the guardian may act on it, so participants get status only.
     * In this demo the "SMS" is simulated; an ADMIN can fetch the clearly
     * labelled simulated guardian SMS link via
     * {@link #issueSimulatedGuardianSmsLinkForAdmin(ScribeMatch)}.
     */
    @Transactional
    public Map<String, Object> createConsentLink(ScribeMatch match) {
        GuardianConsent consent = consentRepository.findByMatchId(match.getId())
                .orElseGet(() -> issueConsent(match));
        return Map.of(
                "consentId", consent.getId(),
                "status", consent.getStatus(),
                "expiresAt", consent.getExpiresAt().toString(),
                "guardianName", consent.getGuardianName(),
                "simulatedSmsNotice", consent.getSimulatedSmsNotice(),
                "disclaimer", "Platform safeguarding practice (simulated SMS in demo mode — not a legal determination). "
                        + "The consent link itself is sent to the guardian only and is never shown to the examinee or scribe."
        );
    }

    /**
     * ADMIN-only demo helper: rotates the token and returns the simulated
     * guardian SMS link so a judge/admin can open the guardian page.
     * Callers must enforce the ADMIN role (the /api/v1/admin/** chain does);
     * rotating invalidates any previously issued link.
     */
    @Transactional
    public Map<String, Object> issueSimulatedGuardianSmsLinkForAdmin(ScribeMatch match) {
        IssuedConsent issued = issueConsentWithToken(match);
        GuardianConsent consent = issued.consent();
        String url = publicBaseUrl + "/consent/" + issued.rawToken();
        return Map.of(
                "simulated", true,
                "label", "SIMULATED guardian SMS (demo only — no real SMS was sent; admin-only view)",
                "consentId", consent.getId(),
                "status", consent.getStatus(),
                "expiresAt", consent.getExpiresAt().toString(),
                "guardianName", consent.getGuardianName(),
                "guardianPhoneMasked", consent.getGuardianPhoneMasked() != null ? consent.getGuardianPhoneMasked() : "",
                "consentUrl", url,
                "token", issued.rawToken(),
                "simulatedSmsNotice", "[SIMULATED SMS — DEMO ONLY] To: " + consent.getGuardianName()
                        + " | Platform safeguarding consent requested for exam support. Link: " + url
        );
    }

    private record IssuedConsent(GuardianConsent consent, String rawToken) {}

    private GuardianConsent issueConsent(ScribeMatch match) {
        return issueConsentWithToken(match).consent();
    }

    private IssuedConsent issueConsentWithToken(ScribeMatch match) {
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

        // The notice stored/returned to participants never contains the link.
        String smsNotice = notificationService.sendSimulated(
                "SMS",
                guardianName + " (" + guardianPhone + ")",
                "Platform safeguarding consent requested for exam support. "
                        + "The consent link is delivered to the guardian only (simulated in demo; "
                        + "an admin can view the simulated SMS). It is never shown to the examinee or scribe."
        );
        consent.setSimulatedSmsNotice(smsNotice);
        consentRepository.save(consent);

        auditService.record(null, "GUARDIAN_CONSENT_LINK_CREATED", "ScribeMatch",
                match.getId().toString(), "Safeguarding consent token issued (hashed in DB, link withheld from participants)");

        return new IssuedConsent(consent, rawToken);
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
                "identityVerificationStatus", "TOKEN_POSSESSION_ONLY_UNVERIFIED",
                "simulatedNotice", "Demo safeguarding acknowledgement workflow (link possession does not independently verify guardian identity; no real SMS or statutory signature)."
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

        // Idempotent replay handling: repeating the exact same decision returns the recorded outcome.
        String desiredStatus = approved ? "APPROVED" : "REJECTED";
        if (desiredStatus.equals(consent.getStatus()) && consent.getSignedAt() != null) {
            return Map.of(
                    "status", consent.getStatus(),
                    "safeguardingCleared", consent.getMatch().isSafeguardingCleared(),
                    "signedAt", consent.getSignedAt().toString(),
                    "idempotentReplay", true
            );
        }

        if (consent.getAttempts() >= consent.getMaxAttempts()) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ATTEMPTS_EXCEEDED", "Maximum consent verification attempts exceeded.");
        }

        consent.incrementAttempts();
        if (!"PENDING".equals(consent.getStatus()) ||
                !java.util.Set.of("NOMINATED","ACCEPTED").contains(consent.getMatch().getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "CONSENT_CLOSED", "This consent request is closed.");
        }
        consent.setStatus(desiredStatus);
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
