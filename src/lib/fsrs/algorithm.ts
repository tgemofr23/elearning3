/**
 * FSRS (Free Spaced Repetition Scheduler) v5 - Implementation
 *
 * Algorithme de répétition espacée state-of-the-art basé sur :
 * - Le modèle DSR (Difficulty, Stability, Retrievability)
 * - L'oubli exponentiel négatif
 *
 * Référence : https://github.com/open-spaced-repetition/fsrs4anki
 */

import type { FSRSCard } from '@/types/database'

// --- Types ---

export type Rating = 1 | 2 | 3 | 4 // Again, Hard, Good, Easy
export type CardState = 'new' | 'learning' | 'review' | 'relearning'

export interface FSRSParameters {
  request_retention: number   // Rétention cible (ex: 0.9 = 90%)
  maximum_interval: number    // Intervalle max en jours
  w: number[]                 // 19 poids du modèle FSRS
}

export interface SchedulingResult {
  stability: number
  difficulty: number
  due_date: Date
  state: CardState
  reps: number
  lapses: number
}

export interface ReviewLog {
  rating: Rating
  reviewed_at: Date
  elapsed_days: number
  scheduled_days: number
}

// --- Constantes par défaut ---

// Poids FSRS v5 optimisés (valeurs par défaut du papier)
export const DEFAULT_WEIGHTS: number[] = [
  0.40255, 1.18385, 3.173, 15.69105,  // w0-w3 : initial stability pour chaque rating
  7.1949,  0.5345,  1.4604, 0.0046,   // w4-w7 : difficulty
  1.54575, 0.1192,  1.01925, 1.9395,  // w8-w11 : stability after recall
  0.11,    0.29605, 2.2698, 0.2315,   // w12-w15 : stability after forgetting
  2.9898,  0.51655, 0.6621            // w16-w18 : additional parameters
]

export const DEFAULT_PARAMETERS: FSRSParameters = {
  request_retention: 0.9,
  maximum_interval: 365,
  w: DEFAULT_WEIGHTS,
}

// --- Fonctions utilitaires ---

/** Calcule la retrievability (probabilité de rappel) */
export function retrievability(stability: number, elapsedDays: number): number {
  if (stability <= 0) return 0
  return Math.pow(1 + elapsedDays / (9 * stability), -1)
}

/** Calcule le nombre de jours avant que R tombe sous le seuil */
export function nextInterval(stability: number, requestRetention: number): number {
  return Math.max(1, Math.round(9 * stability * (1 / requestRetention - 1)))
}

/** Clamp une valeur entre min et max */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Jours écoulés entre deux dates */
function daysBetween(a: Date, b: Date): number {
  return Math.max(0, (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24))
}

// --- Algorithme FSRS ---

export class FSRS {
  private p: FSRSParameters

  constructor(params?: Partial<FSRSParameters>) {
    this.p = {
      ...DEFAULT_PARAMETERS,
      ...params,
      w: params?.w?.length === 19 ? params.w : DEFAULT_WEIGHTS,
    }
  }

  /** Stabilité initiale selon le premier rating */
  private initStability(rating: Rating): number {
    return Math.max(0.1, this.p.w[rating - 1])
  }

  /** Difficulté initiale selon le premier rating */
  private initDifficulty(rating: Rating): number {
    return clamp(
      this.p.w[4] - Math.exp(this.p.w[5] * (rating - 1)) + 1,
      1,
      10
    )
  }

  /** Nouvelle difficulté après un review */
  private nextDifficulty(d: number, rating: Rating): number {
    const newD = d - this.p.w[6] * (rating - 3)
    // Mean reversion vers la difficulté initiale
    const meanRevert = this.p.w[7] * (this.initDifficulty(4) - newD)
    return clamp(newD + meanRevert, 1, 10)
  }

  /** Nouvelle stabilité après un recall réussi (rating >= 2) */
  private nextRecallStability(
    d: number,
    s: number,
    r: number,
    rating: Rating
  ): number {
    const hardPenalty = rating === 2 ? this.p.w[15] : 1
    const easyBonus = rating === 4 ? this.p.w[16] : 1

    return (
      s *
      (1 +
        Math.exp(this.p.w[8]) *
        (11 - d) *
        Math.pow(s, -this.p.w[9]) *
        (Math.exp((1 - r) * this.p.w[10]) - 1) *
        hardPenalty *
        easyBonus)
    )
  }

  /** Nouvelle stabilité après un oubli (rating = 1) */
  private nextForgetStability(
    d: number,
    s: number,
    r: number
  ): number {
    return (
      this.p.w[11] *
      Math.pow(d, -this.p.w[12]) *
      (Math.pow(s + 1, this.p.w[13]) - 1) *
      Math.exp((1 - r) * this.p.w[14])
    )
  }

  /**
   * Planifie la prochaine review d'une carte
   * C'est la fonction principale de l'algorithme
   */
  schedule(
    card: Pick<FSRSCard, 'stability' | 'difficulty' | 'state' | 'reps' | 'lapses' | 'last_review'>,
    rating: Rating,
    now: Date = new Date()
  ): SchedulingResult {
    const { state, reps, lapses } = card
    let s = Number(card.stability)
    let d = Number(card.difficulty)

    // --- Carte nouvelle ---
    if (state === 'new') {
      s = this.initStability(rating)
      d = this.initDifficulty(rating)

      if (rating === 1) {
        // Again sur nouvelle carte → learning
        return {
          stability: s,
          difficulty: d,
          due_date: this.addMinutes(now, 1),
          state: 'learning',
          reps: 0,
          lapses: 0,
        }
      }

      // Hard/Good/Easy → review
      const interval = Math.min(
        nextInterval(s, this.p.request_retention),
        this.p.maximum_interval
      )
      return {
        stability: s,
        difficulty: d,
        due_date: this.addDays(now, interval),
        state: 'review',
        reps: 1,
        lapses: 0,
      }
    }

    // --- Cartes en learning / relearning ---
    if (state === 'learning' || state === 'relearning') {
      if (rating === 1) {
        // Again → rester en learning/relearning
        s = this.initStability(rating)
        return {
          stability: s,
          difficulty: this.nextDifficulty(d, rating),
          due_date: this.addMinutes(now, 5),
          state: state,
          reps: reps,
          lapses: state === 'relearning' ? lapses : lapses,
        }
      }

      // Graduation vers review
      s = this.initStability(rating)
      d = this.nextDifficulty(d, rating)
      const interval = Math.min(
        nextInterval(s, this.p.request_retention),
        this.p.maximum_interval
      )
      return {
        stability: s,
        difficulty: d,
        due_date: this.addDays(now, interval),
        state: 'review',
        reps: reps + 1,
        lapses: lapses,
      }
    }

    // --- Carte en review ---
    const elapsedDays = card.last_review
      ? daysBetween(new Date(card.last_review), now)
      : 0
    const r = retrievability(s, elapsedDays)

    d = this.nextDifficulty(d, rating)

    if (rating === 1) {
      // Oubli → relearning
      s = this.nextForgetStability(d, s, r)
      return {
        stability: s,
        difficulty: d,
        due_date: this.addMinutes(now, 5),
        state: 'relearning',
        reps: reps,
        lapses: lapses + 1,
      }
    }

    // Recall réussi
    s = this.nextRecallStability(d, s, r, rating)
    const interval = Math.min(
      nextInterval(s, this.p.request_retention),
      this.p.maximum_interval
    )
    return {
      stability: s,
      difficulty: d,
      due_date: this.addDays(now, interval),
      state: 'review',
      reps: reps + 1,
      lapses: lapses,
    }
  }

  /** Calcule la retrievability actuelle d'une carte */
  getRetrievability(card: Pick<FSRSCard, 'stability' | 'last_review'>, now: Date = new Date()): number {
    if (!card.last_review) return 0
    const elapsed = daysBetween(new Date(card.last_review), now)
    return retrievability(Number(card.stability), elapsed)
  }

  // --- Helpers de dates ---

  private addDays(date: Date, days: number): Date {
    const result = new Date(date)
    result.setDate(result.getDate() + days)
    return result
  }

  private addMinutes(date: Date, minutes: number): Date {
    const result = new Date(date)
    result.setMinutes(result.getMinutes() + minutes)
    return result
  }
}

// Singleton avec paramètres par défaut
export const fsrs = new FSRS()
