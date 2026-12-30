-- V4: columns the JPA entities already map but V1-V3 never created
-- (production runs ddl-auto: validate, so these must exist), and
-- ON DELETE SET NULL for user references that must survive account deletion
-- (audit trail, issue reports, authority decision attribution).
-- PostgreSQL only: Flyway is enabled in the prod profile; local/test use H2
-- with Flyway disabled and ddl-auto: update, so DO blocks are safe here.

ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS blocked BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS ip_address VARCHAR(64);

-- Relax the three FKs to ON DELETE SET NULL. Constraint names are looked up in
-- pg_constraint instead of assuming PostgreSQL's default naming, so this works
-- whether V1 created them inline (audit_logs_actor_id_fkey, ...) or a later
-- manual change renamed them. Re-running drops and re-adds the same rule.
DO $$
DECLARE
    target RECORD;
    existing_name TEXT;
BEGIN
    FOR target IN
        SELECT * FROM (VALUES
            ('audit_logs', 'actor_id', 'fk_audit_logs_actor_id'),
            ('issue_reports', 'reporter_id', 'fk_issue_reports_reporter_id'),
            ('scribe_matches', 'authority_decided_by', 'fk_scribe_matches_authority_decided_by')
        ) AS t(table_name, column_name, constraint_name)
    LOOP
        SELECT con.conname INTO existing_name
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
        WHERE con.contype = 'f'
          AND rel.relname = target.table_name
          AND nsp.nspname = current_schema()
          AND EXISTS (
              SELECT 1 FROM pg_attribute att
              WHERE att.attrelid = rel.oid
                AND att.attnum = ANY (con.conkey)
                AND att.attname = target.column_name
          )
        LIMIT 1;

        IF existing_name IS NOT NULL THEN
            EXECUTE format('ALTER TABLE %I DROP CONSTRAINT %I', target.table_name, existing_name);
        END IF;

        EXECUTE format(
            'ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES users(id) ON DELETE SET NULL',
            target.table_name, target.constraint_name, target.column_name);
    END LOOP;
END $$;
