package bd.shrutisathi.directory;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "exam_centres")
public class ExamCentre {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, length = 120)
    private String area;

    @Column(nullable = false)
    private int seats = 20;

    @Column(nullable = false)
    private boolean ramp;

    @Column(nullable = false)
    private boolean lift;

    @Column(name = "quiet_room", nullable = false)
    private boolean quietRoom;

    @Column(name = "large_print", nullable = false)
    private boolean largePrint;

    @Column(nullable = false)
    private boolean verified = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public ExamCentre() {}

    public ExamCentre(String name, String area, int seats, boolean ramp, boolean lift,
                      boolean quietRoom, boolean largePrint, boolean verified) {
        this.name = name;
        this.area = area;
        this.seats = seats;
        this.ramp = ramp;
        this.lift = lift;
        this.quietRoom = quietRoom;
        this.largePrint = largePrint;
        this.verified = verified;
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }
    public int getSeats() { return seats; }
    public void setSeats(int seats) { this.seats = seats; }
    public boolean isRamp() { return ramp; }
    public void setRamp(boolean ramp) { this.ramp = ramp; }
    public boolean isLift() { return lift; }
    public void setLift(boolean lift) { this.lift = lift; }
    public boolean isQuietRoom() { return quietRoom; }
    public void setQuietRoom(boolean quietRoom) { this.quietRoom = quietRoom; }
    public boolean isLargePrint() { return largePrint; }
    public void setLargePrint(boolean largePrint) { this.largePrint = largePrint; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public Instant getCreatedAt() { return createdAt; }
}
