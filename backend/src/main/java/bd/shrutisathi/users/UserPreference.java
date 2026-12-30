package bd.shrutisathi.users;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_preferences")
public class UserPreference {
    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "contrast_theme", nullable = false, length = 32)
    private String contrastTheme = "DARK_TEAL";

    @Column(name = "language_code", nullable = false, length = 8)
    private String languageCode = "bn";

    @Column(name = "font_scale", nullable = false)
    private double fontScale = 1.0;

    @Column(name = "reduced_motion", nullable = false)
    private boolean reducedMotion = false;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UserPreference() {}

    public UserPreference(UUID userId) {
        this.userId = userId;
    }

    public UUID getUserId() { return userId; }
    public String getContrastTheme() { return contrastTheme; }
    public void setContrastTheme(String contrastTheme) { this.contrastTheme = contrastTheme; }
    public String getLanguageCode() { return languageCode; }
    public void setLanguageCode(String languageCode) { this.languageCode = languageCode; }
    public double getFontScale() { return fontScale; }
    public void setFontScale(double fontScale) { this.fontScale = fontScale; }
    public boolean isReducedMotion() { return reducedMotion; }
    public void setReducedMotion(boolean reducedMotion) { this.reducedMotion = reducedMotion; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
