-- ============================================================
-- ADAPTIVE LEARNING PLATFORM - Schema initial
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE competency_level AS ENUM ('macro', 'sub', 'leaf');
CREATE TYPE atom_type AS ENUM (
  'notion', 'example', 'counter_example', 'question',
  'case_study', 'simulation', 'recall', 'video_capsule',
  'real_challenge', 'conversation'
);
CREATE TYPE atom_status AS ENUM ('draft', 'published');
CREATE TYPE session_mode AS ENUM ('sprint', 'practice');
CREATE TYPE fsrs_state AS ENUM ('new', 'learning', 'review', 'relearning');
CREATE TYPE user_role AS ENUM ('admin', 'learner');
CREATE TYPE cognitive_load AS ENUM ('low', 'medium', 'high');
CREATE TYPE atom_format AS ENUM ('text', 'audio', 'video', 'interactive');
CREATE TYPE device_type AS ENUM ('mobile', 'desktop');
CREATE TYPE ai_mode AS ENUM ('tutor', 'simulator', 'evaluator', 'metacognitive');
CREATE TYPE subscription_status AS ENUM ('active', 'canceled', 'past_due', 'trialing');

-- ============================================================
-- BRIQUE 0: User Roles
-- ============================================================

CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'learner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- ============================================================
-- BRIQUE 1: Competency Graph
-- ============================================================

CREATE TABLE competencies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id UUID REFERENCES competencies(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  level_in_tree competency_level NOT NULL DEFAULT 'leaf',
  prerequisite_ids UUID[] DEFAULT '{}',
  difficulty_range NUMERIC[] DEFAULT '{1, 10}',
  tags TEXT[] DEFAULT '{}',
  order_index INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_competencies_parent ON competencies(parent_id);

-- ============================================================
-- BRIQUE 2: Learner Model
-- ============================================================

CREATE TABLE learner_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_competency_levels JSONB NOT NULL DEFAULT '{}',
  error_patterns JSONB NOT NULL DEFAULT '{}',
  preferred_formats atom_type[] DEFAULT '{}',
  retention_profile JSONB NOT NULL DEFAULT '{"request_retention": 0.9, "maximum_interval": 365, "w": []}',
  avg_session_duration INTEGER NOT NULL DEFAULT 0,
  dominant_device device_type NOT NULL DEFAULT 'mobile',
  motivation_score INTEGER NOT NULL DEFAULT 50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- ============================================================
-- BRIQUE 4: Content Atomization Layer
-- ============================================================

CREATE TABLE learning_atoms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  competency_id UUID NOT NULL REFERENCES competencies(id) ON DELETE CASCADE,
  type atom_type NOT NULL,
  content JSONB NOT NULL DEFAULT '{}',
  difficulty INTEGER NOT NULL DEFAULT 5 CHECK (difficulty BETWEEN 1 AND 10),
  duration_seconds INTEGER NOT NULL DEFAULT 60,
  format atom_format NOT NULL DEFAULT 'text',
  context_tags TEXT[] DEFAULT '{}',
  cognitive_load cognitive_load NOT NULL DEFAULT 'medium',
  prerequisites UUID[] DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  status atom_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_atoms_competency ON learning_atoms(competency_id);
CREATE INDEX idx_atoms_type ON learning_atoms(type);
CREATE INDEX idx_atoms_status ON learning_atoms(status);

-- ============================================================
-- BRIQUE 5: AI Tutor Layer
-- ============================================================

CREATE TABLE ai_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  atom_id UUID REFERENCES learning_atoms(id) ON DELETE SET NULL,
  competency_id UUID NOT NULL REFERENCES competencies(id),
  session_id UUID,
  messages JSONB NOT NULL DEFAULT '[]',
  mode ai_mode NOT NULL DEFAULT 'tutor',
  pedagogical_protocol TEXT NOT NULL DEFAULT '',
  outcome JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_conversations_user ON ai_conversations(user_id);
CREATE INDEX idx_conversations_session ON ai_conversations(session_id);

-- ============================================================
-- BRIQUE 6: Assessment Engine
-- ============================================================

CREATE TABLE assessment_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  atom_id UUID NOT NULL REFERENCES learning_atoms(id) ON DELETE CASCADE,
  competency_id UUID NOT NULL REFERENCES competencies(id),
  response JSONB NOT NULL DEFAULT '{}',
  score INTEGER NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  error_type TEXT,
  feedback_given TEXT NOT NULL DEFAULT '',
  mastery_delta NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assessments_user ON assessment_results(user_id);
CREATE INDEX idx_assessments_competency ON assessment_results(competency_id);
CREATE INDEX idx_assessments_created ON assessment_results(created_at);

-- ============================================================
-- FSRS Cards (Spaced Repetition)
-- ============================================================

CREATE TABLE fsrs_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  competency_id UUID NOT NULL REFERENCES competencies(id),
  atom_id UUID NOT NULL REFERENCES learning_atoms(id) ON DELETE CASCADE,
  stability NUMERIC NOT NULL DEFAULT 0,
  difficulty NUMERIC NOT NULL DEFAULT 0,
  due_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_review TIMESTAMPTZ,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  state fsrs_state NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, atom_id)
);

CREATE INDEX idx_fsrs_user_due ON fsrs_cards(user_id, due_date);
CREATE INDEX idx_fsrs_state ON fsrs_cards(state);

-- ============================================================
-- BRIQUE 7: Engagement Engine
-- ============================================================

CREATE TABLE user_streaks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE(user_id)
);

CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_type TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}',
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_achievements_user ON user_achievements(user_id);

CREATE TABLE weekly_challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge JSONB NOT NULL DEFAULT '{}',
  progress INTEGER NOT NULL DEFAULT 0,
  target INTEGER NOT NULL DEFAULT 1,
  week_start DATE NOT NULL DEFAULT DATE_TRUNC('week', CURRENT_DATE)::DATE,
  UNIQUE(user_id, week_start)
);

-- ============================================================
-- BRIQUE 8: Analytics
-- ============================================================

CREATE TABLE learning_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  device device_type NOT NULL DEFAULT 'mobile',
  session_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_user ON learning_events(user_id);
CREATE INDEX idx_events_type ON learning_events(event_type);
CREATE INDEX idx_events_created ON learning_events(created_at);
CREATE INDEX idx_events_session ON learning_events(session_id);

-- ============================================================
-- Sessions
-- ============================================================

CREATE TABLE learning_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode session_mode NOT NULL,
  device device_type NOT NULL DEFAULT 'mobile',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  atoms_completed INTEGER NOT NULL DEFAULT 0,
  competencies_touched UUID[] DEFAULT '{}'
);

CREATE INDEX idx_sessions_user ON learning_sessions(user_id);
CREATE INDEX idx_sessions_started ON learning_sessions(started_at);

-- ============================================================
-- Paiement (architecture preparee, pas d'implementation)
-- ============================================================

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free',
  status subscription_status NOT NULL DEFAULT 'active',
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  UNIQUE(user_id)
);

-- ============================================================
-- TRIGGERS: auto-update updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_competencies_updated
  BEFORE UPDATE ON competencies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_learner_profiles_updated
  BEFORE UPDATE ON learner_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_learning_atoms_updated
  BEFORE UPDATE ON learning_atoms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_fsrs_cards_updated
  BEFORE UPDATE ON fsrs_cards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- TRIGGER: auto-create learner profile + streak on signup
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_roles (user_id, role) VALUES (NEW.id, 'learner');
  INSERT INTO learner_profiles (user_id) VALUES (NEW.id);
  INSERT INTO user_streaks (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE learner_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_atoms ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE fsrs_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user is admin
CREATE OR REPLACE FUNCTION is_admin(uid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles WHERE user_id = uid AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- user_roles: users see their own, admins see all
CREATE POLICY "Users can read own role" ON user_roles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage roles" ON user_roles
  FOR ALL USING (is_admin(auth.uid()));

-- competencies: everyone reads, admins write
CREATE POLICY "Anyone can read competencies" ON competencies
  FOR SELECT USING (true);
CREATE POLICY "Admins can manage competencies" ON competencies
  FOR ALL USING (is_admin(auth.uid()));

-- learner_profiles: users see/edit own
CREATE POLICY "Users manage own profile" ON learner_profiles
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all profiles" ON learner_profiles
  FOR SELECT USING (is_admin(auth.uid()));

-- learning_atoms: published visible to all, admins manage all
CREATE POLICY "Anyone can read published atoms" ON learning_atoms
  FOR SELECT USING (status = 'published' OR is_admin(auth.uid()));
CREATE POLICY "Admins can manage atoms" ON learning_atoms
  FOR ALL USING (is_admin(auth.uid()));

-- ai_conversations: users see own
CREATE POLICY "Users manage own conversations" ON ai_conversations
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all conversations" ON ai_conversations
  FOR SELECT USING (is_admin(auth.uid()));

-- assessment_results: users see own
CREATE POLICY "Users manage own assessments" ON assessment_results
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all assessments" ON assessment_results
  FOR SELECT USING (is_admin(auth.uid()));

-- fsrs_cards: users see own
CREATE POLICY "Users manage own fsrs cards" ON fsrs_cards
  FOR ALL USING (auth.uid() = user_id);

-- user_streaks: users see own
CREATE POLICY "Users manage own streaks" ON user_streaks
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all streaks" ON user_streaks
  FOR SELECT USING (is_admin(auth.uid()));

-- user_achievements: users see own
CREATE POLICY "Users manage own achievements" ON user_achievements
  FOR ALL USING (auth.uid() = user_id);

-- weekly_challenges: users see own
CREATE POLICY "Users manage own challenges" ON weekly_challenges
  FOR ALL USING (auth.uid() = user_id);

-- learning_events: users insert own, admins read all
CREATE POLICY "Users insert own events" ON learning_events
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users read own events" ON learning_events
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all events" ON learning_events
  FOR SELECT USING (is_admin(auth.uid()));

-- learning_sessions: users manage own
CREATE POLICY "Users manage own sessions" ON learning_sessions
  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all sessions" ON learning_sessions
  FOR SELECT USING (is_admin(auth.uid()));

-- subscriptions: users see own
CREATE POLICY "Users read own subscription" ON subscriptions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage subscriptions" ON subscriptions
  FOR ALL USING (is_admin(auth.uid()));
