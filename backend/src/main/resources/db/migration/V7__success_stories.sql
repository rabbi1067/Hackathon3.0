-- V7: Admin-managed illustrative success stories shown on the public homepage.
-- No personal data is collected; all records are tagged synthetic=TRUE unless
-- real consent-verified stories are added in production.

CREATE TABLE success_stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    initials VARCHAR(4) NOT NULL,
    badge VARCHAR(64) NOT NULL,
    quote TEXT NOT NULL,
    author_meta VARCHAR(160) NOT NULL,
    accent VARCHAR(32) NOT NULL DEFAULT 'FOREST',
    published BOOLEAN NOT NULL DEFAULT TRUE,
    synthetic BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_success_stories_published_order
    ON success_stories(published, sort_order ASC, created_at DESC);
