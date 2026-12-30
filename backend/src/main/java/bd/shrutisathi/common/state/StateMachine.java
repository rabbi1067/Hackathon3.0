package bd.shrutisathi.common.state;

import bd.shrutisathi.common.exception.ApiException;
import org.springframework.http.HttpStatus;
import java.util.Map;
import java.util.Set;

/** Explicit transition matrix. Illegal transitions fail with 409. */
public final class StateMachine {
    private StateMachine() {}

    private static final Map<String, Set<String>> REQUEST = Map.of(
        "SUBMITTED", Set.of("MATCHING", "AUTHORITY_REVIEW", "APPROVED", "REJECTED", "CANCELLED"),
        "MATCHING", Set.of("AUTHORITY_REVIEW", "APPROVED", "REJECTED", "CANCELLED", "SUBMITTED"),
        "AUTHORITY_REVIEW", Set.of("APPROVED", "REJECTED", "MATCHING", "CANCELLED"),
        "APPROVED", Set.of("MATCHING", "COMPLETED", "CANCELLED"),
        "REJECTED", Set.of("SUBMITTED", "MATCHING"),
        "CANCELLED", Set.of("SUBMITTED"),
        "COMPLETED", Set.of()
    );

    private static final Map<String, Set<String>> MATCH = Map.of(
        "NOMINATED", Set.of("ACCEPTED", "REJECTED", "WITHDRAWN", "APPROVED"),
        "ACCEPTED", Set.of("APPROVED", "REJECTED", "WITHDRAWN", "PROMOTED"),
        "APPROVED", Set.of("WITHDRAWN", "PROMOTED", "COMPLETED"),
        "PROMOTED", Set.of("APPROVED", "WITHDRAWN", "COMPLETED"),
        "REJECTED", Set.of(),
        "WITHDRAWN", Set.of(),
        "COMPLETED", Set.of()
    );

    /** Valid examination-request statuses (single source of truth). */
    public static Set<String> requestStatuses() { return REQUEST.keySet(); }

    public static void guardRequest(String from, String to) { guard(REQUEST, from, to); }
    public static void guardMatch(String from, String to) { guard(MATCH, from, to); }

    private static void guard(Map<String, Set<String>> matrix, String from, String to) {
        if (from == null || to == null || from.equals(to)) return;
        Set<String> allowed = matrix.get(from);
        if (allowed == null || !allowed.contains(to)) {
            throw new ApiException(HttpStatus.CONFLICT, "ILLEGAL_TRANSITION",
                "Illegal state transition: " + from + " -> " + to);
        }
    }
}
