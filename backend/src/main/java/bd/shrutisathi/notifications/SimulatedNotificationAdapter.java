package bd.shrutisathi.notifications;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Explicitly simulated notification adapter for hackathon demo mode.
 * Never claims a real SMS/email was delivered.
 */
@Service
public class SimulatedNotificationAdapter implements NotificationService {
    private static final Logger log = LoggerFactory.getLogger(SimulatedNotificationAdapter.class);

    @Override
    public String sendSimulated(String channel, String recipientLabel, String message) {
        String notice = "[SIMULATED " + channel.toUpperCase() + " — DEMO ONLY] To: " + recipientLabel + " | " + message;
        log.info("Simulated {} notification recorded",channel);
        return notice;
    }
}
