-- Migration 008: Add learner_persona JSONB to learner_profiles
-- Stores personal identity data for content personalization:
-- display_name, age_range, profession, industry, interests, learning_goal, goal_detail, preferred_tone

ALTER TABLE learner_profiles
ADD COLUMN IF NOT EXISTS learner_persona JSONB NOT NULL DEFAULT '{}';

-- Add comment for documentation
COMMENT ON COLUMN learner_profiles.learner_persona IS 'Personal identity data for content personalization: {display_name, age_range, profession, industry, interests[], learning_goal, goal_detail, preferred_tone}';
