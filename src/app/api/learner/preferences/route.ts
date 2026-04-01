import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('learner_profiles')
      .select('learning_preferences')
      .eq('user_id', user.id)
      .single()

    return NextResponse.json({
      preferences: (profile as { learning_preferences: Record<string, unknown> } | null)?.learning_preferences || {},
    })
  } catch (error) {
    console.error('Preferences GET error:', error)
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const updates = await request.json()

    // Validate allowed keys
    const allowedKeys = ['preferred_duration', 'target_competency_id', 'active_course_id']
    const sanitized: Record<string, unknown> = {}
    for (const key of allowedKeys) {
      if (key in updates) {
        sanitized[key] = updates[key]
      }
    }

    // Merge with existing preferences
    const { data: existing } = await supabase
      .from('learner_profiles')
      .select('learning_preferences')
      .eq('user_id', user.id)
      .single()

    const currentPrefs = (existing as { learning_preferences: Record<string, unknown> } | null)?.learning_preferences || {}
    const merged = { ...currentPrefs, ...sanitized }

    const { error } = await supabase
      .from('learner_profiles')
      .update({ learning_preferences: merged })
      .eq('user_id', user.id)

    if (error) throw error

    return NextResponse.json({ preferences: merged })
  } catch (error) {
    console.error('Preferences PATCH error:', error)
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
