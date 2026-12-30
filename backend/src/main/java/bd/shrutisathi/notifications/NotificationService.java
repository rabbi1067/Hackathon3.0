package bd.shrutisathi.notifications;

public interface NotificationService {
    String sendSimulated(String channel, String recipientLabel, String message);
}
