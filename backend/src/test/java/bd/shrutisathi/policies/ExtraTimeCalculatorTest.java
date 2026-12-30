package bd.shrutisathi.policies;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;

class ExtraTimeCalculatorTest {

    private final ExtraTimeCalculator calculator = new ExtraTimeCalculator();

    @Test
    void threeHourExamGetsFortyFiveExtraMinutes() {
        assertEquals(45, calculator.calculate(180, 15, 10));
    }

    @Test
    void thirtyMinuteExamRespectsMinimumTenMinutes() {
        assertEquals(10, calculator.calculate(30, 15, 10));
    }

    @Test
    void ninetyMinuteExamRoundsProportionalUp() {
        assertEquals(23, calculator.calculate(90, 15, 10));
    }
}
