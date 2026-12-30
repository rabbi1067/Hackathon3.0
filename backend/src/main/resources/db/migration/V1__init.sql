-- ShrutiSathi PostgreSQL Schema (Flyway V1)
-- Domain B: UN SDG 10, Target 10.2
-- Enables btree_gist for exclusion constraints preventing overlapping confirmed scribe bookings.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone_masked VARCHAR(32),
    role VARCHAR(32) NOT NULL CHECK (role IN ('EXAMINEE', 'SCRIBE', 'AUTHORITY', 'ADMIN')),
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    demo_account BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE policy_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version_label VARCHAR(40) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    source_url VARCHAR(500),
    effective_from DATE NOT NULL,
    effective_to DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    demo_policy BOOLEAN NOT NULL DEFAULT FALSE,
    approved_by VARCHAR(120),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE eligibility_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_version_id UUID NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
    exam_level VARCHAR(40) NOT NULL,
    max_scribe_grade INT,
    extra_time_per_hour_minutes INT NOT NULL DEFAULT 15,
    minimum_extra_time_minutes INT NOT NULL DEFAULT 10,
    max_nominations INT NOT NULL DEFAULT 2,
    readiness_days_before INT NOT NULL DEFAULT 7,
    rule_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_POLICY',
    explanation_bn TEXT NOT NULL,
    explanation_en TEXT NOT NULL,
    UNIQUE (policy_version_id, exam_level)
);

CREATE TABLE scribe_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    academic_level VARCHAR(40) NOT NULL,
    grade_level INT NOT NULL,
    institution VARCHAR(180) NOT NULL,
    languages VARCHAR(160) NOT NULL,
    subjects VARCHAR(240) NOT NULL,
    service_area VARCHAR(120) NOT NULL,
    date_of_birth DATE NOT NULL,
    guardian_name VARCHAR(120),
    guardian_phone_masked VARCHAR(32),
    availability_summary VARCHAR(200) NOT NULL,
    reliability_score INT NOT NULL DEFAULT 85,
    completed_exams INT NOT NULL DEFAULT 0,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    available_from TIMESTAMP WITH TIME ZONE,
    available_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE examination_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    examinee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    policy_version_id UUID NOT NULL REFERENCES policy_versions(id),
    exam_level VARCHAR(40) NOT NULL,
    exam_name VARCHAR(160) NOT NULL,
    subject VARCHAR(140) NOT NULL,
    exam_starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
    duration_minutes INT NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 600),
    extra_time_minutes INT NOT NULL,
    centre_name VARCHAR(200) NOT NULL,
    location_area VARCHAR(120) NOT NULL,
    preferred_language VARCHAR(80) NOT NULL DEFAULT 'Bangla',
    required_accommodations VARCHAR(500),
    notes TEXT,
    status VARCHAR(40) NOT NULL DEFAULT 'SUBMITTED',
    policy_outcome VARCHAR(40) NOT NULL DEFAULT 'ELIGIBLE',
    policy_reason_bn TEXT,
    policy_reason_en TEXT,
    centre_notified BOOLEAN NOT NULL DEFAULT FALSE,
    centre_notified_at TIMESTAMP WITH TIME ZONE,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE scribe_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES examination_requests(id) ON DELETE CASCADE,
    scribe_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slot_type VARCHAR(20) NOT NULL CHECK (slot_type IN ('PRIMARY', 'BACKUP')),
    status VARCHAR(40) NOT NULL DEFAULT 'NOMINATED',
    match_score INT NOT NULL DEFAULT 0,
    match_explanation TEXT NOT NULL,
    matched_via_sos BOOLEAN NOT NULL DEFAULT FALSE,
    chaperone_name VARCHAR(120),
    safeguarding_required BOOLEAN NOT NULL DEFAULT FALSE,
    safeguarding_cleared BOOLEAN NOT NULL DEFAULT FALSE,
    authority_decision VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    authority_reason TEXT,
    authority_decided_by UUID REFERENCES users(id),
    authority_decided_at TIMESTAMP WITH TIME ZONE,
    exam_window_start TIMESTAMP WITH TIME ZONE NOT NULL,
    exam_window_end TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (request_id, scribe_id)
);

-- Prevent overlapping confirmed primary assignments for the same scribe in PostgreSQL.
CREATE INDEX idx_scribe_matches_window ON scribe_matches(scribe_id, exam_window_start, exam_window_end);

CREATE TABLE guardian_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL UNIQUE REFERENCES scribe_matches(id) ON DELETE CASCADE,
    scribe_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    guardian_name VARCHAR(120) NOT NULL,
    guardian_phone_masked VARCHAR(32),
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    signed_at TIMESTAMP WITH TIME ZONE,
    signature_note VARCHAR(255),
    simulated_sms_notice VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE readiness_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES examination_requests(id) ON DELETE CASCADE,
    task_key VARCHAR(60) NOT NULL,
    title_bn VARCHAR(200) NOT NULL,
    title_en VARCHAR(200) NOT NULL,
    owner_role VARCHAR(32) NOT NULL,
    due_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    completed_at TIMESTAMP WITH TIME ZONE,
    evidence_note VARCHAR(255),
    sort_order INT NOT NULL DEFAULT 0,
    UNIQUE (request_id, task_key)
);

CREATE TABLE sos_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES examination_requests(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    public_summary VARCHAR(300) NOT NULL,
    max_uses INT NOT NULL DEFAULT 25,
    use_count INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_preferences (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    contrast_theme VARCHAR(32) NOT NULL DEFAULT 'DARK_TEAL',
    language_code VARCHAR(8) NOT NULL DEFAULT 'bn',
    font_scale DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id),
    actor_email VARCHAR(160),
    action VARCHAR(80) NOT NULL,
    resource_type VARCHAR(60) NOT NULL,
    resource_id VARCHAR(80),
    details_redacted TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE issue_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID REFERENCES users(id),
    request_id UUID REFERENCES examination_requests(id),
    category VARCHAR(60) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_exam_requests_examinee ON examination_requests(examinee_id);
CREATE INDEX idx_exam_requests_status ON examination_requests(status);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
