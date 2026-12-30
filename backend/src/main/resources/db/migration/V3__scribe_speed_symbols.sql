ALTER TABLE scribe_profiles ADD COLUMN writing_speed_wpm INTEGER;
ALTER TABLE scribe_profiles ADD COLUMN symbol_familiarity VARCHAR(160);
ALTER TABLE scribe_profiles ADD COLUMN speed_verified BOOLEAN NOT NULL DEFAULT FALSE;
