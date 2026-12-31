package bd.shrutisathi.assistant;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class VoiceDraftParserControllerTest {

    @Test
    void parsesMixedBanglaEnglishTranscriptWithBanglaDigits() {
        Map<String, Object> res = VoiceDraftParserController.parseLocal(
                "আমি SSC পরীক্ষা দিব, সাধারণ গণিত, ১৮০ মিনিট, বড় হরফের প্রশ্ন আর নিরিবিলি কক্ষ লাগবে",
                "bn");
        assertThat(res.get("examLevel")).isEqualTo("SSC");
        assertThat(res.get("subject")).isEqualTo("General Mathematics");
        assertThat(res.get("durationMinutes")).isEqualTo(180);
        assertThat(res.get("preferredLanguage")).isEqualTo("Bangla");
        @SuppressWarnings("unchecked")
        List<String> acc = (List<String>) res.get("accommodations");
        assertThat(acc).contains("Large-print question paper", "Quiet separate seating");
    }

    @Test
    void parsesHoursInEnglishAndBanglaToMinutes() {
        Map<String, Object> en = VoiceDraftParserController.parseLocal(
                "HSC Physics exam 2.5 hours in English with wheelchair ramp", "en");
        assertThat(en.get("examLevel")).isEqualTo("HSC");
        assertThat(en.get("subject")).isEqualTo("Physics");
        assertThat(en.get("durationMinutes")).isEqualTo(150);
        assertThat(en.get("preferredLanguage")).isEqualTo("English");
        @SuppressWarnings("unchecked")
        List<String> acc = (List<String>) en.get("accommodations");
        assertThat(acc).contains("Wheelchair / ground-floor ramp access");

        Map<String, Object> bn = VoiceDraftParserController.parseLocal("জেএসসি ইংরেজি ৩ ঘণ্টা", "bn");
        assertThat(bn.get("examLevel")).isEqualTo("JSC");
        assertThat(bn.get("subject")).isEqualTo("English");
        assertThat(bn.get("durationMinutes")).isEqualTo(180);
    }

    @Test
    void normalizesBanglaDigitsSafely() {
        assertThat(VoiceDraftParserController.normalizeDigits("১৮০ মিনিট, ২০২৬")).isEqualTo("180 মিনিট, 2026");
    }
}
