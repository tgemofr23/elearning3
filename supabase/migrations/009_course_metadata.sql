-- Migration 009: Add metadata JSONB to competencies for course-level display info
-- Each macro competency = a "course/formation"
-- metadata stores: course_emoji, course_color, short_title, target_audience

ALTER TABLE competencies ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Update existing ChatGPT macro competency with course metadata
UPDATE competencies
SET metadata = '{"course_emoji": "🤖", "course_color": "#ff7b03", "short_title": "ChatGPT", "target_audience": "adult"}'
WHERE level_in_tree = 'macro' AND title LIKE '%ChatGPT%';
