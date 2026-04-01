/**
 * Decision Engine - Règles pédagogiques
 *
 * Définit les règles qui déterminent la sélection et le séquençage
 * des atomes d'apprentissage. Chaque règle a une priorité et des conditions.
 */

import type { CompetencyMastery } from '@/lib/learner'
import type { FSRSCard, LearningAtom, LearnerPersona, SessionMode } from '@/types/database'

// --- Types ---

export type DecisionAction =
  | 'review_due'         // Réviser une carte due (FSRS)
  | 'remediate'          // Remédier une erreur récurrente
  | 'introduce_new'      // Introduire un nouvel atome
  | 'deepen'             // Approfondir une compétence partiellement maîtrisée
  | 'challenge'          // Proposer un défi pour une compétence bien maîtrisée
  | 'recall'             // Rappel actif
  | 'diagnostic'         // Diagnostic initial

export interface DecisionContext {
  userId: string
  mode: SessionMode
  competencyMasteries: CompetencyMastery[]
  dueCards: FSRSCard[]
  availableAtoms: LearningAtom[]
  completedAtomIds: string[]
  sessionAtomsCompleted: number
  sessionDurationSeconds: number
  motivationScore: number
  errorPatterns: Record<string, string[]>
  persona?: LearnerPersona | null
}

export interface DecisionResult {
  action: DecisionAction
  atomId: string | null          // Atome sélectionné (null si diagnostic)
  competencyId: string | null
  reason: string                 // Explication (pour debug / analytics)
  priority: number               // 0-100
  metadata?: Record<string, unknown>
}

export interface Rule {
  name: string
  priority: number               // Plus haut = vérifié en premier
  condition: (ctx: DecisionContext) => boolean
  execute: (ctx: DecisionContext) => DecisionResult | null
}

// --- Règles ---

/**
 * Règle 1 : Reviews dues (FSRS) — Priorité maximale
 * Si des cartes sont dues, les réviser en premier
 */
export const reviewDueRule: Rule = {
  name: 'review_due',
  priority: 100,
  condition: (ctx) => ctx.dueCards.length > 0,
  execute: (ctx) => {
    // Trier par date due (les plus en retard d'abord)
    const sorted = [...ctx.dueCards].sort(
      (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
    )
    const card = sorted[0]

    return {
      action: 'review_due',
      atomId: card.atom_id,
      competencyId: card.competency_id,
      reason: `Carte due depuis ${card.due_date} (${card.state})`,
      priority: 100,
      metadata: { cardState: card.state, reps: card.reps },
    }
  },
}

/**
 * Règle 2 : Remédiation — Si erreurs récurrentes détectées
 * Priorise la remédiation sur l'avancement
 */
export const remediationRule: Rule = {
  name: 'remediation',
  priority: 90,
  condition: (ctx) => {
    // Vérifier si une compétence a >= 3 erreurs du même type
    return Object.values(ctx.errorPatterns).some(errors => {
      const counts = countOccurrences(errors)
      return Object.values(counts).some(count => count >= 3)
    })
  },
  execute: (ctx) => {
    // Trouver la compétence avec le plus d'erreurs récurrentes
    let worstCompetencyId: string | null = null
    let maxErrors = 0
    let errorType = ''

    for (const mastery of ctx.competencyMasteries) {
      const errors = ctx.errorPatterns[mastery.competencyId] || []
      const counts = countOccurrences(errors)

      for (const [type, count] of Object.entries(counts)) {
        if (count > maxErrors) {
          maxErrors = count
          worstCompetencyId = mastery.competencyId
          errorType = type
        }
      }
    }

    if (!worstCompetencyId) return null

    // Chercher un atome de remédiation (notion ou example pour cette compétence)
    const remediationAtom = ctx.availableAtoms.find(
      a => a.competency_id === worstCompetencyId &&
        (a.type === 'notion' || a.type === 'counter_example') &&
        !ctx.completedAtomIds.includes(a.id)
    )

    if (!remediationAtom) return null

    return {
      action: 'remediate',
      atomId: remediationAtom.id,
      competencyId: worstCompetencyId,
      reason: `Erreur récurrente "${errorType}" (${maxErrors}x) sur la compétence`,
      priority: 90,
      metadata: { errorType, count: maxErrors },
    }
  },
}

/**
 * Règle 3 : Rappel actif — Renforcer la mémoire
 * Après 2-3 atomes, insérer un rappel
 */
export const recallRule: Rule = {
  name: 'recall',
  priority: 70,
  condition: (ctx) => {
    // Insérer un rappel tous les 3 atomes
    return ctx.sessionAtomsCompleted > 0 && ctx.sessionAtomsCompleted % 3 === 0
  },
  execute: (ctx) => {
    // Trouver un atome de rappel pour les compétences touchées récemment
    const touchedCompetencies = ctx.competencyMasteries
      .filter(m => m.lastActivity !== null)
      .sort((a, b) => {
        const aDate = a.lastActivity ? new Date(a.lastActivity).getTime() : 0
        const bDate = b.lastActivity ? new Date(b.lastActivity).getTime() : 0
        return bDate - aDate
      })

    for (const mastery of touchedCompetencies) {
      const recallAtom = ctx.availableAtoms.find(
        a => a.competency_id === mastery.competencyId &&
          a.type === 'recall' &&
          !ctx.completedAtomIds.includes(a.id)
      )

      if (recallAtom) {
        return {
          action: 'recall',
          atomId: recallAtom.id,
          competencyId: mastery.competencyId,
          reason: `Rappel actif après ${ctx.sessionAtomsCompleted} atomes`,
          priority: 70,
        }
      }
    }

    return null
  },
}

/**
 * Règle 4 : Approfondissement — Compétence en cours d'acquisition
 * Niveau entre 30-70 : proposer des exercices plus difficiles
 */
export const deepenRule: Rule = {
  name: 'deepen',
  priority: 60,
  condition: (ctx) => {
    return ctx.competencyMasteries.some(m => m.level >= 30 && m.level < 70)
  },
  execute: (ctx) => {
    // Compétence la plus proche de la maîtrise mais pas encore maîtrisée
    const target = ctx.competencyMasteries
      .filter(m => m.level >= 30 && m.level < 70)
      .sort((a, b) => b.level - a.level)[0]

    if (!target) return null

    // Chercher un atome de difficulté adaptée (un peu au-dessus du niveau)
    const targetDifficulty = Math.ceil(target.level / 10)
    const atom = ctx.availableAtoms
      .filter(
        a => a.competency_id === target.competencyId &&
          !ctx.completedAtomIds.includes(a.id) &&
          (a.type === 'question' || a.type === 'case_study' || a.type === 'simulation')
      )
      .sort((a, b) => {
        // Atomes les plus proches de la difficulté cible
        return Math.abs(a.difficulty - targetDifficulty) - Math.abs(b.difficulty - targetDifficulty)
      })[0]

    if (!atom) return null

    return {
      action: 'deepen',
      atomId: atom.id,
      competencyId: target.competencyId,
      reason: `Approfondissement compétence niveau ${target.level}/100`,
      priority: 60,
      metadata: { targetLevel: target.level, atomDifficulty: atom.difficulty },
    }
  },
}

/**
 * Règle 5 : Challenge — Compétence bien maîtrisée (>= 70)
 * Proposer des défis réels ou études de cas
 */
export const challengeRule: Rule = {
  name: 'challenge',
  priority: 50,
  condition: (ctx) => {
    return ctx.competencyMasteries.some(m => m.level >= 70)
  },
  execute: (ctx) => {
    const target = ctx.competencyMasteries
      .filter(m => m.level >= 70)
      .sort((a, b) => a.level - b.level)[0] // La moins maîtrisée des "bonnes"

    if (!target) return null

    const atom = ctx.availableAtoms.find(
      a => a.competency_id === target.competencyId &&
        !ctx.completedAtomIds.includes(a.id) &&
        (a.type === 'real_challenge' || a.type === 'case_study' || a.type === 'simulation')
    )

    if (!atom) return null

    return {
      action: 'challenge',
      atomId: atom.id,
      competencyId: target.competencyId,
      reason: `Défi pour compétence maîtrisée à ${target.level}%`,
      priority: 50,
    }
  },
}

/**
 * Règle 6 : Introduction de nouveau contenu — Fallback
 * Si rien d'autre, introduire un nouvel atome
 */
export const introduceNewRule: Rule = {
  name: 'introduce_new',
  priority: 30,
  condition: (ctx) => {
    return ctx.availableAtoms.some(a => !ctx.completedAtomIds.includes(a.id))
  },
  execute: (ctx) => {
    // Trouver la compétence avec le plus bas niveau (ou non commencée)
    const competencyScores = new Map<string, number>()

    for (const atom of ctx.availableAtoms) {
      if (!competencyScores.has(atom.competency_id)) {
        const mastery = ctx.competencyMasteries.find(m => m.competencyId === atom.competency_id)
        competencyScores.set(atom.competency_id, mastery?.level || 0)
      }
    }

    // Trier : compétences non commencées d'abord, puis les plus faibles
    const sortedCompetencies = [...competencyScores.entries()]
      .sort((a, b) => a[1] - b[1])

    for (const [competencyId] of sortedCompetencies) {
      // D'abord une notion, puis des questions faciles
      const atom = ctx.availableAtoms
        .filter(
          a => a.competency_id === competencyId &&
            !ctx.completedAtomIds.includes(a.id)
        )
        .sort((a, b) => {
          // Notion d'abord, puis par difficulté croissante
          const typeOrder: Record<string, number> = {
            notion: 0, recall: 1, question: 2,
            case_study: 3, simulation: 4, real_challenge: 5,
          }
          const aOrder = typeOrder[a.type] ?? 10
          const bOrder = typeOrder[b.type] ?? 10
          if (aOrder !== bOrder) return aOrder - bOrder
          return a.difficulty - b.difficulty
        })[0]

      if (atom) {
        return {
          action: 'introduce_new',
          atomId: atom.id,
          competencyId: competencyId,
          reason: `Nouveau contenu pour compétence (niveau: ${competencyScores.get(competencyId)}%)`,
          priority: 30,
        }
      }
    }

    return null
  },
}

// --- Helpers ---

function countOccurrences(arr: string[]): Record<string, number> {
  return arr.reduce((acc, val) => {
    acc[val] = (acc[val] || 0) + 1
    return acc
  }, {} as Record<string, number>)
}

// --- Export des règles par défaut (ordonnées par priorité) ---

export const DEFAULT_RULES: Rule[] = [
  reviewDueRule,
  remediationRule,
  recallRule,
  deepenRule,
  challengeRule,
  introduceNewRule,
].sort((a, b) => b.priority - a.priority)
