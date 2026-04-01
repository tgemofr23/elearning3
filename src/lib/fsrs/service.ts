/**
 * FSRS Service - Interface entre l'algorithme FSRS et Supabase
 *
 * Gère les cartes FSRS pour chaque paire (user, atom)
 * Planifie les reviews, enregistre les résultats
 */

import { createClient } from '@/lib/supabase/server'
import { FSRS, type Rating, type SchedulingResult } from './algorithm'
import type { FSRSCard, FSRSParameters } from '@/types/database'

export class FSRSService {
  private fsrs: FSRS

  constructor(params?: Partial<FSRSParameters>) {
    this.fsrs = new FSRS(params)
  }

  /**
   * Récupère ou crée une carte FSRS pour un (user, atom)
   */
  async getOrCreateCard(
    userId: string,
    atomId: string,
    competencyId: string
  ): Promise<FSRSCard> {
    const supabase = await createClient()

    // Chercher la carte existante
    const { data: existing } = await supabase
      .from('fsrs_cards')
      .select('*')
      .eq('user_id', userId)
      .eq('atom_id', atomId)
      .single()

    if (existing) return existing as FSRSCard

    // Créer une nouvelle carte
    const { data: newCard, error } = await supabase
      .from('fsrs_cards')
      .insert({
        user_id: userId,
        competency_id: competencyId,
        atom_id: atomId,
        stability: 0,
        difficulty: 0,
        due_date: new Date().toISOString(),
        state: 'new',
        reps: 0,
        lapses: 0,
      })
      .select()
      .single()

    if (error) throw new Error(`Failed to create FSRS card: ${error.message}`)
    return newCard as FSRSCard
  }

  /**
   * Enregistre un review et met à jour la carte
   */
  async recordReview(
    userId: string,
    atomId: string,
    competencyId: string,
    rating: Rating
  ): Promise<SchedulingResult> {
    const supabase = await createClient()

    // Récupérer ou créer la carte
    const card = await this.getOrCreateCard(userId, atomId, competencyId)

    // Calculer le scheduling
    const now = new Date()
    const result = this.fsrs.schedule(card, rating, now)

    // Mettre à jour la carte en DB
    const { error } = await supabase
      .from('fsrs_cards')
      .update({
        stability: result.stability,
        difficulty: result.difficulty,
        due_date: result.due_date.toISOString(),
        last_review: now.toISOString(),
        state: result.state,
        reps: result.reps,
        lapses: result.lapses,
        updated_at: now.toISOString(),
      })
      .eq('id', card.id)

    if (error) throw new Error(`Failed to update FSRS card: ${error.message}`)

    return result
  }

  /**
   * Récupère les cartes dues pour un utilisateur (à réviser maintenant)
   */
  async getDueCards(
    userId: string,
    limit: number = 20
  ): Promise<FSRSCard[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('fsrs_cards')
      .select('*')
      .eq('user_id', userId)
      .lte('due_date', new Date().toISOString())
      .order('due_date', { ascending: true })
      .limit(limit)

    if (error) throw new Error(`Failed to get due cards: ${error.message}`)
    return (data || []) as FSRSCard[]
  }

  /**
   * Récupère les cartes dues pour une compétence spécifique
   */
  async getDueCardsByCompetency(
    userId: string,
    competencyId: string,
    limit: number = 10
  ): Promise<FSRSCard[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('fsrs_cards')
      .select('*')
      .eq('user_id', userId)
      .eq('competency_id', competencyId)
      .lte('due_date', new Date().toISOString())
      .order('due_date', { ascending: true })
      .limit(limit)

    if (error) throw new Error(`Failed to get due cards by competency: ${error.message}`)
    return (data || []) as FSRSCard[]
  }

  /**
   * Récupère toutes les cartes d'un utilisateur pour une compétence
   */
  async getCardsByCompetency(
    userId: string,
    competencyId: string
  ): Promise<FSRSCard[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('fsrs_cards')
      .select('*')
      .eq('user_id', userId)
      .eq('competency_id', competencyId)

    if (error) throw new Error(`Failed to get cards by competency: ${error.message}`)
    return (data || []) as FSRSCard[]
  }

  /**
   * Récupère les cartes dues pour un ensemble de compétences (cours)
   */
  async getDueCardsByCompetencies(
    userId: string,
    competencyIds: string[],
    limit: number = 20
  ): Promise<FSRSCard[]> {
    if (competencyIds.length === 0) return []
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('fsrs_cards')
      .select('*')
      .eq('user_id', userId)
      .in('competency_id', competencyIds)
      .lte('due_date', new Date().toISOString())
      .order('due_date', { ascending: true })
      .limit(limit)

    if (error) throw new Error(`Failed to get due cards by competencies: ${error.message}`)
    return (data || []) as FSRSCard[]
  }

  /**
   * Calcule les stats de review filtrées par compétences (cours)
   */
  async getReviewStatsByCompetencies(userId: string, competencyIds: string[]): Promise<{
    total: number
    due: number
    learning: number
    review: number
    new: number
  }> {
    if (competencyIds.length === 0) return { total: 0, due: 0, learning: 0, review: 0, new: 0 }
    const supabase = await createClient()
    const now = new Date().toISOString()

    const { data: cards, error } = await supabase
      .from('fsrs_cards')
      .select('state, due_date')
      .eq('user_id', userId)
      .in('competency_id', competencyIds)

    if (error) throw new Error(`Failed to get review stats by competencies: ${error.message}`)

    const allCards = (cards || []) as Pick<FSRSCard, 'state' | 'due_date'>[]

    return {
      total: allCards.length,
      due: allCards.filter(c => c.due_date <= now).length,
      learning: allCards.filter(c => c.state === 'learning' || c.state === 'relearning').length,
      review: allCards.filter(c => c.state === 'review').length,
      new: allCards.filter(c => c.state === 'new').length,
    }
  }

  /**
   * Calcule les stats de review pour un utilisateur
   */
  async getReviewStats(userId: string): Promise<{
    total: number
    due: number
    learning: number
    review: number
    new: number
  }> {
    const supabase = await createClient()
    const now = new Date().toISOString()

    const { data: cards, error } = await supabase
      .from('fsrs_cards')
      .select('state, due_date')
      .eq('user_id', userId)

    if (error) throw new Error(`Failed to get review stats: ${error.message}`)

    const allCards = (cards || []) as Pick<FSRSCard, 'state' | 'due_date'>[]

    return {
      total: allCards.length,
      due: allCards.filter(c => c.due_date <= now).length,
      learning: allCards.filter(c => c.state === 'learning' || c.state === 'relearning').length,
      review: allCards.filter(c => c.state === 'review').length,
      new: allCards.filter(c => c.state === 'new').length,
    }
  }

  /**
   * Calcule la retrievability moyenne d'un utilisateur par compétence
   */
  async getRetentionByCompetency(
    userId: string,
    competencyId: string
  ): Promise<number> {
    const cards = await this.getCardsByCompetency(userId, competencyId)
    if (cards.length === 0) return 0

    const now = new Date()
    const totalR = cards.reduce((sum, card) => {
      return sum + this.fsrs.getRetrievability(card, now)
    }, 0)

    return totalR / cards.length
  }
}

// Service par défaut
export const fsrsService = new FSRSService()
