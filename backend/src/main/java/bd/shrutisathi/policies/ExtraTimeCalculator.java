package bd.shrutisathi.policies;

import org.springframework.stereotype.Component;

/**
 * Policy-configurable extra-time calculator (SRP).
 * Rule: 15 minutes per hour, proportional for shorter durations, minimum 10 minutes.
 */
@Component
public class ExtraTimeCalculator {

    public int calculate(int examDurationMinutes, int extraMinutesPerHour, int minimumExtraMinutes) {
        if (examDurationMinutes <= 0) {
            return 0;
        }
        double proportional = (examDurationMinutes * (double) extraMinutesPerHour) / 60.0;
        int rounded = (int) Math.ceil(proportional - 1e-9);
        return Math.max(minimumExtraMinutes, rounded);
    }
}
