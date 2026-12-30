package bd.shrutisathi.matching;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ScribeMatchingServiceTest {

    @Test
    void singleLetterLanguageDoesNotSubstringMatch() {
        assertFalse(ScribeMatchingService.languageMatches("Bangla, English", "a"));
        assertFalse(ScribeMatchingService.languageMatches("Bangla, English", "Bang"));
        assertFalse(ScribeMatchingService.languageMatches("Bangla, English", "nglish"));
    }

    @Test
    void exactLanguageTokenMatches() {
        assertTrue(ScribeMatchingService.languageMatches("Bangla, English", "Bangla"));
        assertTrue(ScribeMatchingService.languageMatches("Bangla, English", " english "));
        assertTrue(ScribeMatchingService.languageMatches("Bangla;English", "English"));
        assertTrue(ScribeMatchingService.languageMatches("Bangla/English", "Bangla"));
    }

    @Test
    void languageAliasesMatch() {
        assertTrue(ScribeMatchingService.languageMatches("Bangla, English", "bn"));
        assertTrue(ScribeMatchingService.languageMatches("bn, en", "Bangla"));
        assertTrue(ScribeMatchingService.languageMatches("Bengali", "Bangla"));
    }

    @Test
    void nullOrBlankLanguageNeverMatches() {
        assertFalse(ScribeMatchingService.languageMatches(null, "Bangla"));
        assertFalse(ScribeMatchingService.languageMatches("Bangla, English", null));
        assertFalse(ScribeMatchingService.languageMatches("Bangla, English", " "));
    }

    @Test
    void sameAreaMatchesDespiteCaseAndSpacing() {
        assertTrue(ScribeMatchingService.isSameArea("Mirpur, Dhaka", " mirpur , dhaka "));
        assertFalse(ScribeMatchingService.isNearbyArea("Mirpur, Dhaka", "Mirpur, Dhaka"));
    }

    @Test
    void adjacentAreaIsNearby() {
        assertTrue(ScribeMatchingService.isNearbyArea("Pallabi, Dhaka", "Mirpur, Dhaka"));
        assertTrue(ScribeMatchingService.isNearbyArea("Mirpur, Dhaka", "Pallabi, Dhaka"));
        assertTrue(ScribeMatchingService.isNearbyArea("Gulshan, Dhaka", "Banani, Dhaka"));
    }

    @Test
    void nonAdjacentAreaGetsNoNearbyPoints() {
        // Both are real seed/test areas, but Mirpur and Uttara are not adjacent.
        assertFalse(ScribeMatchingService.isNearbyArea("Mirpur, Dhaka", "Uttara, Dhaka"));
        assertFalse(ScribeMatchingService.isNearbyArea("Uttara, Dhaka", "Mirpur, Dhaka"));
        assertFalse(ScribeMatchingService.isNearbyArea("Mirpur, Dhaka", "Jatrabari, Dhaka"));
        assertFalse(ScribeMatchingService.isNearbyArea("Unknownpara, Dhaka", "Mirpur, Dhaka"));
    }

    @Test
    void sameNameInDifferentCityIsNotSameOrNearby() {
        assertFalse(ScribeMatchingService.isSameArea("Mirpur, Dhaka", "Mirpur, Chattogram"));
        assertFalse(ScribeMatchingService.isNearbyArea("Pallabi, Chattogram", "Mirpur, Dhaka"));
    }
}
