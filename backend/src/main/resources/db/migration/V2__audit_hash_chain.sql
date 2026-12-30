ALTER TABLE audit_logs ADD COLUMN prev_hash VARCHAR(64);
ALTER TABLE audit_logs ADD COLUMN curr_hash VARCHAR(64);
CREATE INDEX idx_audit_logs_curr_hash ON audit_logs(curr_hash);
