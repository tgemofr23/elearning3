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
    const {
      sessionId,
      atomId,
      competencyId,
      response,
      score,
      timeSpentSeconds,
      errorType = null,
      feedback = '',
      mode = 'practice',
    } = body

    if (!sessionId || !atomId || !competencyId || score === undefined) {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 })
    }

    // Enregistrer le résultat et obtenir le prochain atome
    const { newLevel, nextAtom } = await decisionEngine.recordResult(
      user.id,
      sessionId,
      atomId,
      competencyId,
      response || {},
      score,
      timeSpentSeconds || 0,
      errorType,
      feedback
    )

    // Récupérer le contenu du prochain atome
    let atomContent = null
    if (nextAtom?.atomId) {
      const { data } = await supabase
        .from('learning_atoms')
        .select('*')
        .eq('id', nextAtom.atomId)
        .single()
      atomContent = data
    }

    return NextResponse.json({
      newLevel,
      decision: nextAtom,
      atom: atomContent,
      sessionComplete: nextAtom === null,
    })
  } catch (error) {
    console.error('Session next error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la progression' },
      { status: 500 }
    )
  }
}
