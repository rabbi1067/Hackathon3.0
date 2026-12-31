package bd.shrutisathi.stories;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "success_stories")
public class SuccessStory {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 4)
    private String initials;

    @Column(nullable = false, length = 64)
    private String badge;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String quote;

    @Column(name = "author_meta", nullable = false, length = 160)
    private String authorMeta;

    @Column(nullable = false, length = 32)
    private String accent = "FOREST";

    @Column(nullable = false)
    private boolean published = true;

    @Column(nullable = false)
    private boolean synthetic = true;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public SuccessStory() {}

    public SuccessStory(String initials, String badge, String quote, String authorMeta,
                        String accent, boolean published, boolean synthetic, int sortOrder) {
        this.initials = initials;
        this.badge = badge;
        this.quote = quote;
        this.authorMeta = authorMeta;
        this.accent = accent;
        this.published = published;
        this.synthetic = synthetic;
        this.sortOrder = sortOrder;
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getInitials() { return initials; }
    public void setInitials(String initials) { this.initials = initials; }
    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }
    public String getQuote() { return quote; }
    public void setQuote(String quote) { this.quote = quote; }
    public String getAuthorMeta() { return authorMeta; }
    public void setAuthorMeta(String authorMeta) { this.authorMeta = authorMeta; }
    public String getAccent() { return accent; }
    public void setAccent(String accent) { this.accent = accent; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
