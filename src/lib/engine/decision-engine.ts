/**
 * Decision Engine - Orchestrateur principal
 *
 * Évalue les règles pédagogiques pour décider du prochain atome
 * à présenter à l'apprenant. Gère aussi les modes Sprint vs Practice.
 */

import { createClient } from '@/lib/supabase/server'
import { fsrsService } from '@/lib/fsrs'
import { learnerModel } from '@/lib/learner'
import { DEFAULT_RULES, type DecisionContext, type DecisionResult, type Rule } from './rules'
import type { LearningAtom, SessionMode } from '@/types/database'

// --- Types ---

export interface SessionConfig {
  mode: SessionMode
  maxDurationSeconds: number
  maxAtoms: number
  targetCompetencyId?: string  // Si l'apprenant choisit une compétence spécifique
}

const SESSION_CONFIGS: Record<SessionMode, Omit<SessionConfig, 'mode' | 'targetCompetencyId'>> = {
  quick: {
    maxDurationSeconds: 3 * 60,  // 3 minutes
    maxAtoms: 3,
  },
  sprint: {
    maxDurationSeconds: 5 * 60,  // 5 minutes
    maxAtoms: 5,
  },
  practice: {
    maxDurationSeconds: 15 * 60, // 15 minutes
    maxAtoms: 15,
  },
}

// --- Decision Engine ---

export class DecisionEngine {
  private rules: Rule[]

  constructor(rules?: Rule[]) {
    this.rules = rules || DEFAULT_RULES
  }

  /**
   * Décide du prochain atome à présenter
   * C'est la méthode principale appelée par le frontend
   */
  async getNextAtom(
    userId: string,
    sessionId: string,
    mode: SessionMode,
    targetCompetencyId?: string,
    courseId?: string
  ): Promise<DecisionResult | null> {
    const supabase = await createClient()

    // 1. Construire le contexte de décision
    const context = await this.buildContext(
      userId, sessionId, mode, targetCompetencyId, courseId
    )

    if (!context) return null

    // 2. Vérifier les limites de session
    const config = SESSION_CONFIGS[mode]
    if (
      context.sessionAtomsCompleted >= config.maxAtoms ||
      context.sessionDurationSeconds >= config.maxDurationSeconds
    ) {
      return null // Session terminée
    }

    // 3. Évaluer les règles dans l'ordre de priorité
    for (const rule of this.rules) {
      if (rule.condition(context)) {
        const result = rule.execute(context)
        if (result) {
          // Logger l'événement de décision
          await this.logDecision(userId, sessionId, result)
          return result
        }
      }
    }

    // 4. Aucune règle n'a matché → session terminée
    return null
  }

  /**
   * Construit le contexte de décision complet
   */
  private async buildContext(
    userId: string,
    sessionId: string,
    mode: SessionMode,
    targetCompetencyId?: string,
    courseId?: string
  ): Promise<DecisionContext | null> {
    const supabase = await createClient()

    // Profil apprenant
    const profile = await learnerModel.getProfile(userId)
    if (!profile) return null

    // Si courseId fourni (et pas de targetCompetencyId), récupérer les sous-compétences du cours
    let subCompetencyIds: string[] | null = null
    if (courseId && !targetCompetencyId) {
      const { data: subComps } = await supabase
        .from('competencies')
        .select('id')
        .eq('parent_id', courseId)

      subCompetencyIds = (subComps || []).map((c: { id: string }) => c.id)
    }

    // Cartes FSRS dues
    let dueCards
    if (targetCompetencyId) {
      dueCards = await fsrsService.getDueCardsByCompetency(userId, targetCompetencyId)
    } else if (subCompetencyIds && subCompetencyIds.length > 0) {
      dueCards = await fsrsService.getDueCardsByCompetencies(userId, subCompetencyIds)
    } else {
      dueCards = await fsrsService.getDueCards(userId)
    }

    // Atomes disponibles (publiés)
    let atomsQuery = supabase
      .from('learning_atoms')
      .select('*')
      .eq('status', 'published')

    if (targetCompetencyId) {
      atomsQuery = atomsQuery.eq('competency_id', targetCompetencyId)
    } else if (subCompetencyIds && subCompetencyIds.length > 0) {
      atomsQuery = atomsQuery.in('competency_id', subCompetencyIds)
    }

    // En mode sprint, limiter la charge cognitive
    if (mode === 'sprint') {
      atomsQuery = atomsQuery.in('cognitive_load', ['low', 'medium'])
    }

    const { data: atoms } = await atomsQuery
    const availableAtoms = (atoms || []) as LearningAtom[]

    // Atomes déjà complétés dans cette session
    const { data: sessionResults } = await supabase
      .from('assessment_results')
      .select('atom_id')
      .eq('user_id', userId)
      // On utilise les résultats récents (dernière heure) comme proxy de session
      .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())

    const completedAtomIds = (sessionResults || []).map(
      (r: { atom_id: string }) => r.atom_id
    )

    // Session en cours
    const { data: session } = await supabase
      .from('learning_sessions')
      .select('atoms_completed, started_at')
      .eq('id', sessionId)
      .single()

    const sessionData = session as { atoms_completed: number; started_at: string } | null
    const sessionAtomsCompleted = sessionData?.atoms_completed || 0
    const sessionDurationSeconds = sessionData?.started_at
      ? Math.floor((Date.now() - new Date(sessionData.started_at).getTime()) / 1000)
      : 0

    // Competency masteries
    const competencyIds = [...new Set(availableAtoms.map(a => a.competency_id))]
    const competencyMasteries = await Promise.all(
      competencyIds.map(id => learnerModel.getCompetencyMastery(userId, id))
    )

    return {
      userId,
      mode,
      competencyMasteries,
      dueCards,
      availableAtoms,
      completedAtomIds,
      sessionAtomsCompleted,
      sessionDurationSeconds,
      motivationScore: profile.motivation_score || 50,
      errorPatterns: (profile.error_patterns as Record<string, string[]>) || {},
      persona: profile.learner_persona || null,
    }
  }

  /**
   * Crée une nouvelle session d'apprentissage
   */
  async startSession(
    userId: string,
    mode: SessionMode,
    device: 'mobile' | 'desktop' = 'mobile'
  ): Promise<string> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('learning_sessions')
      .insert({
        user_id: userId,
        mode,
        device,
        started_at: new Date().toISOString(),
        atoms_completed: 0,
        competencies_touched: [],
      })
      .select('id')
      .single()

    if (error) throw new Error(`Failed to start session: ${error.message}`)
    return (data as { id: string }).id
  }

  /**
   * Termine une session d'apprentissage
   */
  async endSession(sessionId: string, userId: string): Promise<void> {
    const supabase = await createClient()

    const { data: session } = await supabase
      .from('learning_sessions')
      .select('started_at')
      .eq('id', sessionId)
      .single()

    const startedAt = (session as { started_at: string })?.started_at

    await supabase
      .from('learning_sessions')
      .update({
        ended_at: new Date().toISOString(),
      })
      .eq('id', sessionId)

    // Mettre à jour la durée moyenne de session
    if (startedAt) {
      const durationSeconds = Math.floor(
        (Date.now() - new Date(startedAt).getTime()) / 1000
      )
      await learnerModel.updateSessionDuration(userId, durationSeconds)
    }

    // Signal de motivation
    await learnerModel.updateMotivation(userId, 'session_completed')
  }

  /**
   * Enregistre un résultat d'assessment et avance la session
   */
  async recordResult(
    userId: string,
    sessionId: string,
    atomId: string,
    competencyId: string,
    response: Record<string, unknown>,
    score: number,
    timeSpentSeconds: number,
    errorType: string | null,
    feedback: string,
    courseId?: string
  ): Promise<{
    newLevel: number
    nextAtom: DecisionResult | null
  }> {
    const supabase = await createClient()

    // 1. Enregistrer le résultat d'assessment
    await supabase.from('assessment_results').insert({
      user_id: userId,
      atom_id: atomId,
      competency_id: competencyId,
      response,
      score,
      time_spent_seconds: timeSpentSeconds,
      error_type: errorType,
      feedback_given: feedback,
      mastery_delta: (score - 50) / 10,
    })

    // 2. Mettre à jour la session
    const { data: session } = await supabase
      .from('learning_sessions')
      .select('atoms_completed, competencies_touched, mode')
      .eq('id', sessionId)
      .single()

    const sessionData = session as {
      atoms_completed: number
      competencies_touched: string[]
      mode: SessionMode
    } | null

    if (sessionData) {
      const touched = new Set(sessionData.competencies_touched || [])
      touched.add(competencyId)

      await supabase
        .from('learning_sessions')
        .update({
          atoms_completed: (sessionData.atoms_completed || 0) + 1,
          competencies_touched: [...touched],
        })
        .eq('id', sessionId)
    }

    // 3. Traiter l'assessment dans le learner model (FSRS + profil)
    const { newLevel } = await learnerModel.processAssessment(
      userId,
      competencyId,
      atomId,
      score,
      errorType,
      timeSpentSeconds
    )

    // 4. Logger l'événement
    await supabase.from('learning_events').insert({
      user_id: userId,
      event_type: 'atom_completed',
      payload: {
        atom_id: atomId,
        competency_id: competencyId,
        score,
        time_spent: timeSpentSeconds,
        new_level: newLevel,
      },
      session_id: sessionId,
    })

    // 5. Décider du prochain atome
    const nextAtom = await this.getNextAtom(
      userId,
      sessionId,
      sessionData?.mode || 'practice',
      undefined,
      courseId
    )

    return { newLevel, nextAtom }
  }

  /**
   * Log la décision pour analytics
   */
  private async logDecision(
    userId: string,
    sessionId: string,
    decision: DecisionResult
  ): Promise<void> {
    const supabase = await createClient()

    await supabase.from('learning_events').insert({
      user_id: userId,
      event_type: 'decision_made',
      payload: {
        action: decision.action,
        atom_id: decision.atomId,
        competency_id: decision.competencyId,
        reason: decision.reason,
        priority: decision.priority,
        metadata: decision.metadata,
      },
      session_id: sessionId,
    })
  }
}

export const decisionEngine = new DecisionEngine()
