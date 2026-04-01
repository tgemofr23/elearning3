/**
 * Coach IA - Évaluation d'une réponse apprenant
 *
 * Utilise l'Assessment Engine pour évaluer puis
 * met à jour le profil via le Decision Engine
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { assessmentEngine } from '@/lib/assessment'
import { decisionEngine } from '@/lib/engine'
import { engagementService } from '@/lib/engagement'
import { learnerModel } from '@/lib/learner'
import type { LearningAtom } from '@/types/database'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const body = await request.json()
    const {
      atomId,
      sessionId,
      userResponse,
      timeSpentSeconds = 0,
      courseId,
    } = body

    if (!atomId || userResponse === undefined) {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 })
    }

    // Récupérer l'atome
    const { data: atomData, error: atomError } = await supabase
      .from('learning_atoms')
      .select('*')
      .eq('id', atomId)
      .single()

    if (atomError || !atomData) {
      return NextResponse.json({ error: 'Atome non trouvé' }, { status: 404 })
    }

    const atom = atomData as LearningAtom

    // Récupérer la persona pour personnaliser le feedback
    const persona = await learnerModel.getPersona(user.id)

    // Évaluer via l'Assessment Engine
    const assessment = await assessmentEngine.evaluate({
      atom,
      userResponse,
      timeSpentSeconds,
      persona,
    })

    // Si dans une session, enregistrer le résultat et obtenir le prochain atome
    let nextAtom = null
    let newLevel = null

    if (sessionId) {
      const result = await decisionEngine.recordResult(
        user.id,
        sessionId,
        atomId,
        atom.competency_id,
        typeof userResponse === 'string' ? { text: userResponse } : userResponse,
        assessment.score,
        timeSpentSeconds,
        assessment.errorType,
        assessment.feedback,
        courseId
      )
      nextAtom = result.nextAtom
      newLevel = result.newLevel

      // Engagement: calcul synchrone des XP pour affichage immédiat
      const xpEvents = engagementService.calculateXPForAtom(assessment.score, atom.type)
      const totalXPEarned = xpEvents.reduce((sum, e) => sum + e.xp, 0)

      // Écriture engagement (doit être awaité avant la réponse pour éviter un crash cookies())
      await Promise.all([
        engagementService.updateStreak(user.id).catch(() => {}),
        ...xpEvents.map(evt => engagementService.addXP(user.id, evt.xp, evt.label).catch(() => {})),
        engagementService.updateChallengeProgress(user.id, 'atoms', 1).catch(() => {}),
      ])

      // Récupérer le contenu du prochain atome
      if (nextAtom?.atomId) {
        const { data: nextAtomData } = await supabase
          .from('learning_atoms')
          .select('*')
          .eq('id', nextAtom.atomId)
          .single()

        return NextResponse.json({
          assessment,
          newLevel,
          decision: nextAtom,
          nextAtom: nextAtomData,
          sessionComplete: false,
          xpEvents,
          totalXPEarned,
        })
      }
    }

    return NextResponse.json({
      assessment,
      newLevel,
      decision: nextAtom,
      nextAtom: null,
      sessionComplete: nextAtom === null && sessionId !== undefined,
      xpEvents: [],
      totalXPEarned: 0,
    })
  } catch (error) {
    console.error('Evaluate error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de l\'évaluation' },
      { status: 500 }
    )
  }
}
