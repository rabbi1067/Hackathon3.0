package bd.shrutisathi.users;

public enum UserRole {
    EXAMINEE,
    SCRIBE,
    AUTHORITY,
    ADMIN,
    SUPER_ADMIN;

    public boolean hasAdminAccess() {
        return this == ADMIN || this == SUPER_ADMIN;
    }

    public boolean hasAuthorityAccess() {
        return this == AUTHORITY || hasAdminAccess();
    }
}
