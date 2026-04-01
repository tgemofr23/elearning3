/**
 * Learner Model - Profil dynamique de l'apprenant
 *
 * Gère :
 * - Le niveau par compétence (0-100)
 * - Les patterns d'erreurs
 * - Les préférences de format
 * - Le score de motivation
 * - Les statistiques d'apprentissage
 */

import { createClient } from '@/lib/supabase/server'
import { fsrsService } from '@/lib/fsrs'
import type { LearnerProfile, LearnerPersona, AssessmentResult, AtomType } from '@/types/database'

// --- Types ---

export interface CompetencyMastery {
  competencyId: string
  level: number          // 0-100
  retention: number      // 0-1 (FSRS retrievability)
  totalAttempts: number
  recentAccuracy: number // 0-1 sur les 10 dernières tentatives
  errorPatterns: string[]
  lastActivity: string | null
}

export interface LearnerSnapshot {
  profile: LearnerProfile
  competencyMasteries: CompetencyMastery[]
  globalStats: {
    totalSessions: number
    totalAtomsCompleted: number
    avgSessionDuration: number
    currentStreak: number
    overallMastery: number // 0-100
  }
}

// --- Service ---

export class LearnerModelService {
  /**
   * Récupère le profil apprenant
   */
  async getProfile(userId: string): Promise<LearnerProfile | null> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('learner_profiles')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error) return null
    return data as LearnerProfile
  }

  /**
   * Récupère la persona de l'apprenant
   */
  async getPersona(userId: string): Promise<LearnerPersona> {
    const profile = await this.getProfile(userId)
    return (profile?.learner_persona as LearnerPersona) || {}
  }

  /**
   * Met à jour le niveau d'une compétence après un assessment
   */
  async updateCompetencyLevel(
    userId: string,
    competencyId: string,
    score: number,        // 0-100 du dernier assessment
    masteryDelta: number  // variation calculée
  ): Promise<number> {
    const supabase = await createClient()

    // Récupérer le profil actuel
    const profile = await this.getProfile(userId)
    if (!profile) throw new Error('Learner profile not found')

    const currentLevels = profile.current_competency_levels as Record<string, number>
    const currentLevel = currentLevels[competencyId] || 0

    // Calcul du nouveau niveau avec lissage exponentiel
    // EMA = alpha * newValue + (1 - alpha) * oldValue
    const alpha = 0.3 // Facteur de lissage
    const rawNewLevel = currentLevel + masteryDelta
    const smoothedLevel = alpha * score + (1 - alpha) * rawNewLevel
    const newLevel = Math.round(Math.max(0, Math.min(100, smoothedLevel)))

    // Mettre à jour
    currentLevels[competencyId] = newLevel

    const { error } = await supabase
      .from('learner_profiles')
      .update({
        current_competency_levels: currentLevels,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)

    if (error) throw new Error(`Failed to update competency level: ${error.message}`)

    return newLevel
  }

  /**
   * Enregistre un pattern d'erreur pour une compétence
   */
  async recordErrorPattern(
    userId: string,
    competencyId: string,
    errorType: string
  ): Promise<void> {
    const supabase = await createClient()

    const profile = await this.getProfile(userId)
    if (!profile) return

    const errorPatterns = profile.error_patterns as Record<string, string[]>
    const competencyErrors = errorPatterns[competencyId] || []

    // Garder les 20 derniers patterns
    competencyErrors.push(errorType)
    if (competencyErrors.length > 20) {
      competencyErrors.shift()
    }
    errorPatterns[competencyId] = competencyErrors

    await supabase
      .from('learner_profiles')
      .update({
        error_patterns: errorPatterns,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
  }

  /**
   * Met à jour les préférences de format basé sur les performances
   */
  async updateFormatPreferences(
    userId: string,
    format: AtomType,
    success: boolean
  ): Promise<void> {
    const supabase = await createClient()

    const profile = await this.getProfile(userId)
    if (!profile) return

    const prefs = profile.preferred_formats as AtomType[]

    if (success && !prefs.includes(format)) {
      // Ajouter le format s'il performe bien
      prefs.push(format)
    }

    await supabase
      .from('learner_profiles')
      .update({
        preferred_formats: prefs,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
  }

  /**
   * Calcule la maîtrise détaillée d'une compétence
   */
  async getCompetencyMastery(
    userId: string,
    competencyId: string
  ): Promise<CompetencyMastery> {
    const supabase = await createClient()
    const profile = await this.getProfile(userId)

    const level = (profile?.current_competency_levels as Record<string, number>)?.[competencyId] || 0
    const errors = (profile?.error_patterns as Record<string, string[]>)?.[competencyId] || []

    // Retention via FSRS
    const retention = await fsrsService.getRetentionByCompetency(userId, competencyId)

    // Récents assessments pour la précision
    const { data: recentResults } = await supabase
      .from('assessment_results')
      .select('score, created_at')
      .eq('user_id', userId)
      .eq('competency_id', competencyId)
      .order('created_at', { ascending: false })
      .limit(10)

    const results = (recentResults || []) as Pick<AssessmentResult, 'score' | 'created_at'>[]
    const recentAccuracy = results.length > 0
      ? results.reduce((sum, r) => sum + r.score, 0) / (results.length * 100)
      : 0

    return {
      competencyId,
      level,
      retention,
      totalAttempts: results.length,
      recentAccuracy,
      errorPatterns: [...new Set(errors)], // Unique patterns
      lastActivity: results[0]?.created_at || null,
    }
  }

  /**
   * Crée un snapshot complet de l'état de l'apprenant
   */
  async getSnapshot(userId: string): Promise<LearnerSnapshot | null> {
    const supabase = await createClient()

    const profile = await this.getProfile(userId)
    if (!profile) return null

    // Récupérer toutes les compétences touchées
    const competencyIds = Object.keys(
      (profile.current_competency_levels as Record<string, number>) || {}
    )

    // Mastery par compétence
    const competencyMasteries = await Promise.all(
      competencyIds.map(id => this.getCompetencyMastery(userId, id))
    )

    // Stats globales
    const { data: sessions } = await supabase
      .from('learning_sessions')
      .select('atoms_completed, started_at, ended_at')
      .eq('user_id', userId)

    const allSessions = sessions || []
    const totalSessions = allSessions.length
    const totalAtomsCompleted = allSessions.reduce(
      (sum, s) => sum + ((s as { atoms_completed: number }).atoms_completed || 0), 0
    )
    const avgSessionDuration = profile.avg_session_duration || 0

    // Streak
    const { data: streak } = await supabase
      .from('user_streaks')
      .select('current_streak')
      .eq('user_id', userId)
      .single()

    const currentStreak = (streak as { current_streak: number })?.current_streak || 0

    // Mastery global = moyenne des niveaux
    const levels = Object.values(
      (profile.current_competency_levels as Record<string, number>) || {}
    )
    const overallMastery = levels.length > 0
      ? Math.round(levels.reduce((a, b) => a + b, 0) / levels.length)
      : 0

    return {
      profile,
      competencyMasteries,
      globalStats: {
        totalSessions,
        totalAtomsCompleted,
        avgSessionDuration,
        currentStreak,
        overallMastery,
      },
    }
  }

  /**
   * Met à jour la durée moyenne de session
   */
  async updateSessionDuration(
    userId: string,
    sessionDurationSeconds: number
  ): Promise<void> {
    const supabase = await createClient()

    const profile = await this.getProfile(userId)
    if (!profile) return

    // EMA de la durée
    const alpha = 0.2
    const newAvg = Math.round(
      alpha * sessionDurationSeconds + (1 - alpha) * (profile.avg_session_duration || 300)
    )

    await supabase
      .from('learner_profiles')
      .update({
        avg_session_duration: newAvg,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
  }

  /**
   * Met à jour le score de motivation basé sur l'engagement
   */
  async updateMotivation(
    userId: string,
    signal: 'session_completed' | 'streak_continued' | 'session_abandoned' | 'long_absence'
  ): Promise<void> {
    const supabase = await createClient()

    const profile = await this.getProfile(userId)
    if (!profile) return

    let delta = 0
    switch (signal) {
      case 'session_completed': delta = 3; break
      case 'streak_continued': delta = 5; break
      case 'session_abandoned': delta = -5; break
      case 'long_absence': delta = -10; break
    }

    const newMotivation = Math.max(0, Math.min(100, (profile.motivation_score || 50) + delta))

    await supabase
      .from('learner_profiles')
      .update({
        motivation_score: newMotivation,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
  }

  /**
   * Traitement complet après un assessment
   * Orchestre la mise à jour du profil, FSRS, et patterns d'erreurs
   */
  async processAssessment(
    userId: string,
    competencyId: string,
    atomId: string,
    score: number,
    errorType: string | null,
    timeSpentSeconds: number
  ): Promise<{
    newLevel: number
    fsrsResult: Awaited<ReturnType<typeof fsrsService.recordReview>>
  }> {
    // 1. Convertir le score en rating FSRS (1-4)
    const rating = this.scoreToRating(score)

    // 2. Mettre à jour la carte FSRS
    const fsrsResult = await fsrsService.recordReview(userId, atomId, competencyId, rating)

    // 3. Calculer le mastery delta
    const masteryDelta = this.calculateMasteryDelta(score, timeSpentSeconds)

    // 4. Mettre à jour le niveau de compétence
    const newLevel = await this.updateCompetencyLevel(userId, competencyId, score, masteryDelta)

    // 5. Enregistrer le pattern d'erreur si applicable
    if (errorType) {
      await this.recordErrorPattern(userId, competencyId, errorType)
    }

    return { newLevel, fsrsResult }
  }

  /**
   * Convertit un score (0-100) en rating FSRS (1-4)
   */
  private scoreToRating(score: number): 1 | 2 | 3 | 4 {
    if (score < 30) return 1  // Again
    if (score < 60) return 2  // Hard
    if (score < 85) return 3  // Good
    return 4                   // Easy
  }

  /**
   * Calcule le delta de maîtrise basé sur le score et le temps
   */
  private calculateMasteryDelta(score: number, timeSpentSeconds: number): number {
    // Score élevé + temps raisonnable = bon delta
    // Score faible = delta négatif
    // Temps très court (devinette) = delta réduit
    const baseScore = (score - 50) / 10 // -5 à +5

    // Pénalité si réponse trop rapide (< 5s = possible devinette)
    const timeFactor = timeSpentSeconds < 5 ? 0.3 : 1

    return Math.round(baseScore * timeFactor * 10) / 10
  }
}

export const learnerModel = new LearnerModelService()
