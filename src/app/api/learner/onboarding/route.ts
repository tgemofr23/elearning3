import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { LearnerPersona } from '@/types/database'

/**
 * POST /api/learner/onboarding
 * Saves persona + diagnostic answers and initializes the learner profile
 *
 * Body:
 * {
 *   persona?: LearnerPersona,
 *   diagnostic?: { experience, goal, time, context }
 * }
 *
 * Backward-compatible: also accepts flat { experience, goal, time, context }
 */
export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  try {
    const body = await request.json()

    // Support both new format { persona, diagnostic } and legacy flat format
    const persona: LearnerPersona = body.persona || {}
    const answers = body.diagnostic || body // fallback to flat format

    // Map experience level to initial motivation score and competency levels
    const experienceMap: Record<string, { motivation: number; baseLevel: number }> = {
      never:    { motivation: 60, baseLevel: 0 },
      beginner: { motivation: 65, baseLevel: 15 },
      regular:  { motivation: 70, baseLevel: 35 },
      advanced: { motivation: 75, baseLevel: 55 },
    }

    const { motivation, baseLevel } = experienceMap[answers.experience] || { motivation: 50, baseLevel: 0 }

    // Get all competencies to initialize levels
    const { data: competencies } = await supabase
      .from('competencies')
      .select('id, parent_id')

    // Build initial competency levels (base level for all leaf competencies)
    const competencyLevels: Record<string, number> = {}
    if (competencies) {
      for (const comp of competencies) {
        const isParent = competencies.some(c => c.parent_id === comp.id)
        if (!isParent) {
          competencyLevels[comp.id] = baseLevel
        }
      }
    }

    // Map time preference to avg session duration estimate
    const durationMap: Record<string, number> = {
      '3min': 180,
      '10min': 600,
      'flexible': 300,
      'intensive': 900,
    }

    const avgDuration = durationMap[answers.time] || 300

    // Clean persona: remove empty/undefined values
    const cleanPersona: LearnerPersona = {}
    if (persona.display_name) cleanPersona.display_name = persona.display_name.trim()
    if (persona.age_range) cleanPersona.age_range = persona.age_range
    if (persona.profession) cleanPersona.profession = persona.profession.trim()
    if (persona.industry) cleanPersona.industry = persona.industry.trim()
    if (persona.interests && persona.interests.length > 0) cleanPersona.interests = persona.interests
    if (persona.learning_goal) cleanPersona.learning_goal = persona.learning_goal
    if (persona.goal_detail) cleanPersona.goal_detail = persona.goal_detail.trim()
    if (persona.preferred_tone) cleanPersona.preferred_tone = persona.preferred_tone

    // Update the learner profile (upsert to handle missing row)
    const { error } = await supabase
      .from('learner_profiles')
      .upsert({
        user_id: user.id,
        motivation_score: motivation,
        current_competency_levels: competencyLevels,
        avg_session_duration: avgDuration,
        learner_persona: cleanPersona,
        retention_profile: {
          request_retention: 0.9,
          maximum_interval: 365,
          w: [],
          diagnostic_answers: answers,
          completed_at: new Date().toISOString(),
        },
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })

    if (error) throw error

    // Log the onboarding event
    await supabase.from('learning_events').insert({
      user_id: user.id,
      event_type: 'onboarding_completed',
      payload: {
        answers,
        persona: cleanPersona,
        initial_level: baseLevel,
        motivation_score: motivation,
      },
    })

    return NextResponse.json({
      success: true,
      initialLevel: baseLevel,
      motivationScore: motivation,
    })
  } catch (err) {
    console.error('Onboarding error:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
