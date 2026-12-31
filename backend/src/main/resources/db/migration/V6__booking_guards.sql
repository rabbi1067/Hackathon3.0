-- Active invitations reserve the same half-open interval as confirmed work.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE scribe_matches ADD CONSTRAINT active_scribe_windows
  EXCLUDE USING gist (scribe_id WITH =, tstzrange(exam_window_start, exam_window_end, '[)') WITH &&)
  WHERE (status IN ('NOMINATED','ACCEPTED','APPROVED','PROMOTED'))
  DEFERRABLE INITIALLY DEFERRED;

CREATE UNIQUE INDEX one_live_nomination_per_slot ON scribe_matches(request_id, slot_type)
  WHERE status IN ('NOMINATED','ACCEPTED','APPROVED','PROMOTED');
