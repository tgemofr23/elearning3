import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  try {
    // Get all learner profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('learner_profiles')
      .select('*')
      .order('updated_at', { ascending: false })

    if (profilesError) throw profilesError

    // Get user metadata from auth (names, emails)
    // We'll enrich with session and assessment data
    const learners = await Promise.all(
      (profiles || []).map(async (profile) => {
        // Get session stats
        const { count: sessionCount } = await supabase
          .from('learning_sessions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profile.user_id)

        // Get assessment stats
        const { data: assessments } = await supabase
          .from('assessment_results')
          .select('score')
          .eq('user_id', profile.user_id)

        const scores = (assessments || []).map(a => a.score || 0)
        const avgScore = scores.length > 0
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
          : 0

        // Get streak
        const { data: streak } = await supabase
          .from('user_streaks')
          .select('current_streak, longest_streak')
          .eq('user_id', profile.user_id)
          .single()

        return {
          userId: profile.user_id,
          motivationScore: profile.motivation_score,
          avgSessionDuration: profile.avg_session_duration,
          dominantDevice: profile.dominant_device,
          totalSessions: sessionCount || 0,
          totalAssessments: scores.length,
          avgScore,
          currentStreak: streak?.current_streak || 0,
          longestStreak: streak?.longest_streak || 0,
          competencyLevels: profile.current_competency_levels || {},
          lastActive: profile.updated_at,
        }
      })
    )

    return NextResponse.json({ learners })
  } catch (err) {
    console.error('Admin learners error:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
