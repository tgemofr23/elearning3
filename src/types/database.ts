// Types matching the Supabase schema

export type CompetencyLevel = 'macro' | 'sub' | 'leaf'

export type AtomType =
  | 'notion'
  | 'example'
  | 'counter_example'
  | 'question'
  | 'case_study'
  | 'simulation'
  | 'recall'
  | 'video_capsule'
  | 'audio_capsule'
  | 'image_capsule'
  | 'real_challenge'
  | 'conversation'

export type AtomStatus = 'draft' | 'published'
export type SessionMode = 'sprint' | 'practice' | 'quick'
export type FSRSState = 'new' | 'learning' | 'review' | 'relearning'
export type UserRole = 'admin' | 'learner'

export interface CourseMetadata {
  course_emoji?: string       // "🤖", "🧮"
  course_color?: string       // hex color "#ff7b03"
  short_title?: string        // "ChatGPT", "Maths"
  target_audience?: string    // "adult", "child"
}

export interface Competency {
  id: string
  parent_id: string | null
  title: string
  description: string
  level_in_tree: CompetencyLevel
  prerequisite_ids: string[]
  difficulty_range: [number, number]
  tags: string[]
  order_index: number
  metadata?: CourseMetadata
  created_by: string
  created_at: string
  updated_at: string
}

export type AgeRange = 'child' | 'teen' | 'young_adult' | 'adult' | 'senior'
export type LearningGoal = 'professional' | 'personal' | 'academic' | 'curiosity'
export type PreferredTone = 'casual' | 'professional' | 'academic'

export interface LearnerPersona {
  display_name?: string        // "Martin"
  age_range?: AgeRange         // child (8-12), teen (13-17), young_adult (18-25), adult (26-55), senior (56+)
  profession?: string          // Free text: "Responsable marketing"
  industry?: string            // Free text: "Marketing digital"
  interests?: string[]         // ["football", "cuisine", "voyages"]
  learning_goal?: LearningGoal // Why they want to learn
  goal_detail?: string         // Free text: "Automatiser mes tâches de reporting"
  preferred_tone?: PreferredTone // Tone of interactions
}

export interface LearningPreferences {
  preferred_duration?: number    // seconds (180, 420, 900)
  target_competency_id?: string  // focus on a specific competency
  skip_count?: number            // total skips used
  active_course_id?: string      // currently active course (macro competency id)
}

export interface Course {
  id: string
  title: string
  description: string
  metadata: CourseMetadata
}

export interface LearnerProfile {
  id: string
  user_id: string
  current_competency_levels: Record<string, number> // competency_id -> 0-100
  error_patterns: Record<string, string[]> // competency_id -> error types
  preferred_formats: AtomType[]
  retention_profile: FSRSParameters
  avg_session_duration: number // seconds
  dominant_device: 'mobile' | 'desktop'
  motivation_score: number // 0-100
  learning_preferences: LearningPreferences
  learner_persona: LearnerPersona
  created_at: string
  updated_at: string
}

export interface FSRSParameters {
  request_retention: number
  maximum_interval: number
  w: number[] // 19 FSRS weights
}

export interface LearningAtom {
  id: string
  competency_id: string
  type: AtomType
  content: AtomContent
  difficulty: number // 1-10
  duration_seconds: number
  format: 'text' | 'audio' | 'video' | 'interactive'
  context_tags: string[]
  cognitive_load: 'low' | 'medium' | 'high'
  prerequisites: string[]
  created_by: string
  status: AtomStatus
  created_at: string
  updated_at: string
}

// Content varies by atom type
export type AtomContent =
  | QuestionContent
  | CaseStudyContent
  | SimulationContent
  | NotionContent
  | RecallContent
  | RealChallengeContent
  | VideoCapsuleContent
  | AudioCapsuleContent
  | ImageCapsuleContent

export interface QuestionContent {
  type: 'mcq' | 'open' | 'argued_decision'
  question: string
  // MCQ specific
  options?: { text: string; correct: boolean; feedback: string }[]
  // Open/argued specific
  rubric?: string
  expected_elements?: string[]
}

export interface CaseStudyContent {
  scenario: string
  context: string
  questions: { question: string; rubric: string }[]
}

export interface SimulationContent {
  system_prompt: string
  context: string
  role_description: string
  evaluation_criteria: string[]
  max_turns: number
}

export interface NotionContent {
  explanation: string
  example: string
  counter_example?: string
  key_takeaway: string
}

export interface RecallContent {
  prompt: string
  expected_answer: string
  hints: string[]
}

export interface RealChallengeContent {
  mission: string
  instructions: string
  expected_outcome: string
  reflection_questions: string[]
}

export interface VideoCapsuleContent {
  url: string           // YouTube or Vimeo URL
  title?: string
  description?: string
  caption?: string
  start_seconds?: number // Start playback at t=X seconds
}

export interface AudioCapsuleContent {
  audio_url: string    // Supabase Storage public URL
  title?: string
  description?: string
  transcript?: string  // Optional transcript text
  duration_seconds?: number
}

export interface ImageCapsuleContent {
  image_url: string    // Supabase Storage public URL
  alt_text?: string
  caption?: string
  description?: string
}

export interface AIConversation {
  id: string
  user_id: string
  atom_id: string | null
  competency_id: string
  session_id: string
  messages: ConversationMessage[]
  mode: 'tutor' | 'simulator' | 'evaluator' | 'metacognitive'
  pedagogical_protocol: string
  outcome: Record<string, unknown> | null
  created_at: string
}

export interface ConversationMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
  timestamp: string
  audio_url?: string
}

export interface AssessmentResult {
  id: string
  user_id: string
  atom_id: string
  competency_id: string
  response: Record<string, unknown>
  score: number // 0-100
  time_spent_seconds: number
  error_type: string | null
  feedback_given: string
  mastery_delta: number
  created_at: string
}

export interface FSRSCard {
  id: string
  user_id: string
  competency_id: string
  atom_id: string
  stability: number
  difficulty: number
  due_date: string
  last_review: string | null
  reps: number
  lapses: number
  state: FSRSState
  created_at: string
  updated_at: string
}

export interface UserStreak {
  id: string
  user_id: string
  current_streak: number
  longest_streak: number
  last_activity_date: string
}

export interface UserAchievement {
  id: string
  user_id: string
  achievement_type: string
  data: Record<string, unknown>
  earned_at: string
}

export interface LearningEvent {
  id: string
  user_id: string
  event_type: string
  payload: Record<string, unknown>
  device: 'mobile' | 'desktop'
  session_id: string | null
  created_at: string
}

export interface LearningSession {
  id: string
  user_id: string
  mode: SessionMode
  device: 'mobile' | 'desktop'
  started_at: string
  ended_at: string | null
  atoms_completed: number
  competencies_touched: string[]
}

export interface Subscription {
  id: string
  user_id: string
  plan: string
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  current_period_start: string
  current_period_end: string
}
