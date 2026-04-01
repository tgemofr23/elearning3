-- Migration 007: Add learning_preferences column to learner_profiles
-- Stores user preferences: preferred duration, target competency, etc.

ALTER TABLE learner_profiles
ADD COLUMN IF NOT EXISTS learning_preferences JSONB NOT NULL DEFAULT '{}';

COMMENT ON COLUMN learner_profiles.learning_preferences IS 'User learning preferences: preferred_duration, target_competency_id, skip_count, etc.';
