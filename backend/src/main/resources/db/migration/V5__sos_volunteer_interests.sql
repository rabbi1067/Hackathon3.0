-- V5: persist SOS volunteer interest submissions (previously only an audit
-- line + simulated SMS notice; the submission itself was lost).
-- Synthetic/demo data only: no phone, email, or identity document is collected.

CREATE TABLE sos_volunteer_interests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sos_link_id UUID NOT NULL REFERENCES sos_links(id) ON DELETE CASCADE,
    request_id UUID NOT NULL REFERENCES examination_requests(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    grade_level INT NOT NULL CHECK (grade_level >= 1 AND grade_level <= 20),
    institution VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING_VERIFICATION',
    synthetic BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sos_volunteer_interests_created ON sos_volunteer_interests(created_at DESC);
CREATE INDEX idx_sos_volunteer_interests_request ON sos_volunteer_interests(request_id);
