-- V8: Admin-managed examination centres and public exam notices.
-- No personal data is stored; records serve all roles from the live backend.

CREATE TABLE exam_centres (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(160) NOT NULL,
    area VARCHAR(120) NOT NULL,
    seats INT NOT NULL DEFAULT 20 CHECK (seats >= 1 AND seats <= 5000),
    ramp BOOLEAN NOT NULL DEFAULT FALSE,
    lift BOOLEAN NOT NULL DEFAULT FALSE,
    quiet_room BOOLEAN NOT NULL DEFAULT FALSE,
    large_print BOOLEAN NOT NULL DEFAULT FALSE,
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE exam_notices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(180) NOT NULL,
    body TEXT NOT NULL,
    exam_level VARCHAR(32) NOT NULL DEFAULT 'ALL',
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_exam_centres_area ON exam_centres(area);
CREATE INDEX idx_exam_notices_published ON exam_notices(published, created_at DESC);
