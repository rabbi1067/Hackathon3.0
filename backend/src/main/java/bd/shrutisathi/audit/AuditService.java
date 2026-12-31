package bd.shrutisathi.audit;

import bd.shrutisathi.users.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

@Service
public class AuditService {
    private final AuditLogRepository auditLogRepository;
    // Serializes chain appends in this JVM; DB sequence/lock is the production hardening step.
    private final Object chainLock = new Object();

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void record(User actor, String action, String resourceType, String resourceId, String detailsRedacted) {
        record(actor, action, resourceType, resourceId, detailsRedacted, "internal");
    }

    @Transactional
    public void record(User actor, String action, String resourceType, String resourceId, String detailsRedacted, String ipAddress) {
        append(actor, action, resourceType, resourceId, detailsRedacted, ipAddress);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordIndependent(User actor, String action, String resourceType, String resourceId,
                                  String detailsRedacted, String ipAddress) {
        append(actor, action, resourceType, resourceId, detailsRedacted, ipAddress);
    }

    private void append(User actor, String action, String resourceType, String resourceId,
                       String detailsRedacted, String ipAddress) {
        synchronized (chainLock) {
            String prev = auditLogRepository.findTopByOrderByCreatedAtDesc()
                    .map(AuditLog::getCurrHash).orElse("GENESIS");
            if (prev == null) prev = "GENESIS";
            AuditLog log = new AuditLog(
                    actor != null ? actor.getId() : null,
                    actor != null ? actor.getEmail() : "system",
                    action, resourceType, resourceId, detailsRedacted,
                    ipAddress != null && !ipAddress.isBlank() ? ipAddress : "unknown");
            log.setPrevHash(prev);
            log.setCurrHash(sha256(prev + "|" + log.getActorEmail() + "|" + action + "|"
                    + resourceType + "|" + resourceId + "|" + detailsRedacted + "|"
                    + (log.getCreatedAt() != null ? log.getCreatedAt().toEpochMilli() : 0L)));
            auditLogRepository.save(log);
        }
    }

    /** Recomputes the chain; returns count checked and whether it is intact. */
    public Map<String, Object> verifyLedger() {
        List<AuditLog> all = auditLogRepository.findAllByOrderByCreatedAtAsc();
        String expectedPrev = "GENESIS";
        for (AuditLog log : all) {
            if (log.getCurrHash() == null) continue; // pre-chain legacy rows
            if (!expectedPrev.equals(log.getPrevHash())) {
                return Map.of("intact", false, "checked", all.size(), "brokenAt", String.valueOf(log.getId()));
            }
            String recomputed = sha256(log.getPrevHash() + "|" + log.getActorEmail() + "|" + log.getAction()
                    + "|" + log.getResourceType() + "|" + log.getResourceId() + "|" + log.getDetailsRedacted()
                    + "|" + (log.getCreatedAt() != null ? log.getCreatedAt().toEpochMilli() : 0L));
            if (!recomputed.equals(log.getCurrHash())) {
                return Map.of("intact", false, "checked", all.size(), "brokenAt", String.valueOf(log.getId()));
            }
            expectedPrev = log.getCurrHash();
        }
        return Map.of("intact", true, "checked", all.size());
    }

    static String sha256(String input) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public List<AuditLog> recent() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }

    public List<AuditLog> recentForActor(String actorEmail) {
        return auditLogRepository.findTop100ByActorEmailOrderByCreatedAtDesc(actorEmail);
    }

    public List<AuditLog> forResource(String resourceId) {
        return auditLogRepository.findByResourceIdOrderByCreatedAtDesc(resourceId);
    }
}
