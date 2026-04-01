import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { decisionEngine } from '@/lib/engine'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const body = await request.json()
    const { mode, device = 'mobile', targetCompetencyId, courseId } = body

    if (!mode || !['sprint', 'practice', 'quick'].includes(mode)) {
      return NextResponse.json({ error: 'Mode invalide' }, { status: 400 })
    }

    // S'assurer que le profil apprenant existe
    const { data: existingProfile } = await supabase
      .from('learner_profiles')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!existingProfile) {
      console.log('[Session] Creating learner profile for user:', user.id)
      await supabase.from('learner_profiles').insert({
        user_id: user.id,
        current_competency_levels: {},
        error_patterns: {},
        preferred_formats: [],
        retention_profile: {},
        avg_session_duration: 0,
        dominant_device: device,
        motivation_score: 50,
      })
    }

    // Créer la session
    const sessionId = await decisionEngine.startSession(user.id, mode, device)
    console.log('[Session] Session created:', sessionId)

    // Récupérer le premier atome
    const firstAtom = await decisionEngine.getNextAtom(
      user.id,
      sessionId,
      mode,
      targetCompetencyId,
      courseId
    )
    console.log('[Session] First atom decision:', firstAtom ? `${firstAtom.action} - ${firstAtom.atomId}` : 'null')

    // Récupérer le contenu de l'atome si disponible
    let atomContent = null
    if (firstAtom?.atomId) {
      const { data } = await supabase
        .from('learning_atoms')
        .select('*')
        .eq('id', firstAtom.atomId)
        .single()
      atomContent = data
      console.log('[Session] Atom content loaded:', atomContent ? (atomContent as { type: string }).type : 'null')
    }

    return NextResponse.json({
      sessionId,
      decision: firstAtom,
      atom: atomContent,
    })
  } catch (error) {
    console.error('Session start error:', error)
    return NextResponse.json(
      { error: 'Erreur lors du démarrage de la session' },
      { status: 500 }
    )
  }
}
