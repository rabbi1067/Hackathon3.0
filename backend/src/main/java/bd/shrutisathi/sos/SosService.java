package bd.shrutisathi.sos;

import bd.shrutisathi.audit.AuditService;
import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.common.security.TokenHasher;
import bd.shrutisathi.examinations.ExaminationRequest;
import bd.shrutisathi.examinations.ExaminationRequestRepository;
import bd.shrutisathi.notifications.NotificationService;
import bd.shrutisathi.users.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
public class SosService {

    private final SosLinkRepository sosLinkRepository;
    private final SosVolunteerInterestRepository volunteerInterestRepository;
    private final ExaminationRequestRepository requestRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final String publicBaseUrl;

    public SosService(SosLinkRepository sosLinkRepository,
                      SosVolunteerInterestRepository volunteerInterestRepository,
                      ExaminationRequestRepository requestRepository,
                      NotificationService notificationService,
                      AuditService auditService,
                      @Value("${app.public-base-url:http://localhost:3000}") String publicBaseUrl) {
        this.sosLinkRepository = sosLinkRepository;
        this.volunteerInterestRepository = volunteerInterestRepository;
        this.requestRepository = requestRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.publicBaseUrl = publicBaseUrl;
    }

    @Transactional
    public Map<String, Object> createSosLink(UUID requestId, User actor) {
        ExaminationRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Examination request not found."));

        if (!req.getExaminee().getId().equals(actor.getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "REQUEST_NOT_FOUND", "Examination request not found.");
        }

        String rawToken = TokenHasher.generateOpaqueToken(20);
        SosLink link = new SosLink();
        link.setRequest(req);
        link.setTokenHash(TokenHasher.sha256Hex(rawToken));
        // Strictly NO PII (no examinee name, phone, disability info, or certificate)
        link.setPublicSummary(req.getExamLevel() + " volunteer scribe needed in " + req.getLocationArea()
                + " (" + req.getPreferredLanguage() + ", " + req.getDurationMinutes() + " min)");
        link.setExpiresAt(Instant.now().plus(Duration.ofHours(48)));
        sosLinkRepository.save(link);

        auditService.record(actor, "SOS_LINK_GENERATED", "ExaminationRequest", requestId.toString(),
                "Privacy-safe opaque SOS link created without PII");

        String url = publicBaseUrl + "/sos/" + rawToken;
        return Map.of(
                "sosUrl", url,
                "token", rawToken,
                "publicSummary", link.getPublicSummary(),
                "expiresAt", link.getExpiresAt().toString(),
                "privacyNote", "No examinee name, phone, disability details, or certificate are exposed on this public link."
        );
    }

    public Map<String, Object> getPublicSummary(String rawToken) {
        SosLink link = sosLinkRepository.findByTokenHash(TokenHasher.sha256Hex(rawToken))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SOS_NOT_FOUND", "SOS link not found or revoked."));

        if (!link.isActive()) {
            throw new ApiException(HttpStatus.GONE, "SOS_EXPIRED", "This SOS link is no longer accepting volunteer interest.");
        }

        return Map.of(
                "active", true,
                "summary", link.getPublicSummary(),
                "examLevel", link.getRequest().getExamLevel(),
                "locationArea", link.getRequest().getLocationArea(),
                "preferredLanguage", link.getRequest().getPreferredLanguage(),
                "expiresAt", link.getExpiresAt().toString(),
                "spotsLogged", link.getUseCount(),
                "privacyGuarantee", "Examinee identity, phone number, and medical/disability records are hidden by design."
        );
    }

    @Transactional
    public Map<String, Object> registerVolunteerInterest(String rawToken, String fullName, int gradeLevel, String institution) {
        SosLink link = sosLinkRepository.findByTokenHash(TokenHasher.sha256Hex(rawToken))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SOS_NOT_FOUND", "SOS link not found or revoked."));

        if (!link.isActive()) {
            if (Instant.now().isAfter(link.getExpiresAt())) {
                throw new ApiException(HttpStatus.GONE, "SOS_EXPIRED", "This SOS link has expired.");
            }
            throw new ApiException(HttpStatus.CONFLICT, "SOS_CLOSED", "This SOS request is closed or has reached capacity.");
        }

        link.incrementUseCount();
        sosLinkRepository.save(link);

        // Persist the submission itself (synthetic/demo fields only) so an
        // admin can review it; previously it existed only as an audit line.
        SosVolunteerInterest interest = volunteerInterestRepository.save(
                new SosVolunteerInterest(link, link.getRequest(), fullName, gradeLevel, institution));

        String smsNotice = notificationService.sendSimulated(
                "SMS",
                "Platform Coordinator (Demo)",
                "External volunteer interest received via SOS link for " + link.getRequest().getExamLevel()
                        + " in " + link.getRequest().getLocationArea() + " (grade " + gradeLevel + ", " + institution + "). Verification pending."
        );

        auditService.record(null, "SOS_VOLUNTEER_INTEREST", "SosLink", link.getId().toString(),
                "External volunteer interest queued for eligibility & authority verification (grade " + gradeLevel + ")");

        return Map.of(
                "received", true,
                "interestId", interest.getId(),
                "status", interest.getStatus(),
                "syntheticDemo", true,
                "message", "Thank you! Your volunteer interest has been logged for policy eligibility verification before matching.",
                "volunteerName", fullName,
                "verificationRequired", true,
                "simulatedNotice", smsNotice
        );
    }
}
