import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { LearnerPersona } from '@/types/database'

/**
 * GET /api/learner/persona
 * Returns the learner's persona data
 */
export async function GET() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('learner_profiles')
    .select('learner_persona')
    .eq('user_id', user.id)
    .single()

  if (error) {
    return NextResponse.json({ persona: {} })
  }

  return NextResponse.json({
    persona: (data as { learner_persona: LearnerPersona }).learner_persona || {},
  })
}

/**
 * PATCH /api/learner/persona
 * Updates the learner's persona (partial merge)
 */
export async function PATCH(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  try {
    const updates = await request.json() as Partial<LearnerPersona>

    // Validate allowed keys
    const allowedKeys: (keyof LearnerPersona)[] = [
      'display_name', 'age_range', 'profession', 'industry',
      'interests', 'learning_goal', 'goal_detail', 'preferred_tone',
    ]

    const filtered: Partial<LearnerPersona> = {}
    for (const key of allowedKeys) {
      if (key in updates) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (filtered as any)[key] = updates[key]
      }
    }

    // Get current persona and merge
    const { data: profile } = await supabase
      .from('learner_profiles')
      .select('learner_persona')
      .eq('user_id', user.id)
      .single()

    const currentPersona = (profile as { learner_persona: LearnerPersona } | null)?.learner_persona || {}
    const mergedPersona = { ...currentPersona, ...filtered }

    const { error } = await supabase
      .from('learner_profiles')
      .update({
        learner_persona: mergedPersona,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)

    if (error) throw error

    return NextResponse.json({ persona: mergedPersona })
  } catch (err) {
    console.error('Persona update error:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
