import { describe, it, expect } from 'vitest'
import {
  reviewDueRule,
  remediationRule,
  recallRule,
  deepenRule,
  challengeRule,
  introduceNewRule,
  DEFAULT_RULES,
  type DecisionContext,
} from '../rules'
import type { FSRSCard, LearningAtom } from '@/types/database'
import type { CompetencyMastery } from '@/lib/learner'

// --- Helpers ---

function makeAtom(overrides: Partial<LearningAtom> = {}): LearningAtom {
  return {
    id: `atom-${Math.random().toString(36).slice(2, 8)}`,
    competency_id: 'comp-1',
    type: 'question',
    content: {},
    difficulty: 3,
    duration_seconds: 60,
    format: 'text',
    context_tags: [],
    cognitive_load: 'medium',
    prerequisites: [],
    created_by: 'admin',
    status: 'published',
    created_at: '2025-01-01',
    ...overrides,
  } as LearningAtom
}

function makeFSRSCard(overrides: Partial<FSRSCard> = {}): FSRSCard {
  return {
    id: `card-${Math.random().toString(36).slice(2, 8)}`,
    user_id: 'user-1',
    competency_id: 'comp-1',
    atom_id: 'atom-1',
    stability: 5,
    difficulty: 5,
    due_date: '2025-06-01T00:00:00Z', // past due
    last_review: '2025-05-25T00:00:00Z',
    state: 'review',
    reps: 3,
    lapses: 0,
    created_at: '2025-01-01',
    updated_at: '2025-05-25',
    ...overrides,
  } as FSRSCard
}

function makeMastery(overrides: Partial<CompetencyMastery> = {}): CompetencyMastery {
  return {
    competencyId: 'comp-1',
    level: 50,
    totalAttempts: 10,
    recentAccuracy: 0.7,
    errorPatterns: [],
    lastActivity: '2025-06-15',
    retention: 0.85,
    ...overrides,
  }
}

function makeContext(overrides: Partial<DecisionContext> = {}): DecisionContext {
  return {
    userId: 'user-1',
    mode: 'practice',
    competencyMasteries: [makeMastery()],
    dueCards: [],
    availableAtoms: [makeAtom()],
    completedAtomIds: [],
    sessionAtomsCompleted: 0,
    sessionDurationSeconds: 0,
    motivationScore: 50,
    errorPatterns: {},
    ...overrides,
  }
}

// --- Tests ---

describe('DEFAULT_RULES order', () => {
  it('is sorted by descending priority', () => {
    for (let i = 1; i < DEFAULT_RULES.length; i++) {
      expect(DEFAULT_RULES[i - 1].priority).toBeGreaterThanOrEqual(DEFAULT_RULES[i].priority)
    }
  })

  it('has 6 rules', () => {
    expect(DEFAULT_RULES).toHaveLength(6)
  })
})

describe('reviewDueRule', () => {
  it('matches when dueCards is not empty', () => {
    const ctx = makeContext({ dueCards: [makeFSRSCard()] })
    expect(reviewDueRule.condition(ctx)).toBe(true)
  })

  it('does not match when dueCards is empty', () => {
    const ctx = makeContext({ dueCards: [] })
    expect(reviewDueRule.condition(ctx)).toBe(false)
  })

  it('returns the most overdue card first', () => {
    const older = makeFSRSCard({ due_date: '2025-06-01T00:00:00Z', atom_id: 'atom-old' })
    const newer = makeFSRSCard({ due_date: '2025-06-14T00:00:00Z', atom_id: 'atom-new' })
    const ctx = makeContext({ dueCards: [newer, older] })

    const result = reviewDueRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.atomId).toBe('atom-old')
    expect(result!.action).toBe('review_due')
    expect(result!.priority).toBe(100)
  })
})

describe('remediationRule', () => {
  it('does not match without error patterns', () => {
    const ctx = makeContext({ errorPatterns: {} })
    expect(remediationRule.condition(ctx)).toBe(false)
  })

  it('does not match with fewer than 3 errors of the same type', () => {
    const ctx = makeContext({
      errorPatterns: { 'comp-1': ['misunderstanding', 'syntax_error'] },
    })
    expect(remediationRule.condition(ctx)).toBe(false)
  })

  it('matches when 3+ errors of the same type exist', () => {
    const ctx = makeContext({
      errorPatterns: { 'comp-1': ['syntax_error', 'syntax_error', 'syntax_error'] },
    })
    expect(remediationRule.condition(ctx)).toBe(true)
  })

  it('selects a notion or counter_example atom for remediation', () => {
    const notionAtom = makeAtom({ id: 'atom-notion', type: 'notion', competency_id: 'comp-1' })
    const questionAtom = makeAtom({ id: 'atom-q', type: 'question', competency_id: 'comp-1' })
    const ctx = makeContext({
      errorPatterns: { 'comp-1': ['syntax_error', 'syntax_error', 'syntax_error'] },
      competencyMasteries: [makeMastery({ competencyId: 'comp-1' })],
      availableAtoms: [questionAtom, notionAtom],
    })

    const result = remediationRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.atomId).toBe('atom-notion')
    expect(result!.action).toBe('remediate')
  })

  it('returns null if no remediation atom available', () => {
    const questionAtom = makeAtom({ type: 'question', competency_id: 'comp-1' })
    const ctx = makeContext({
      errorPatterns: { 'comp-1': ['syntax_error', 'syntax_error', 'syntax_error'] },
      competencyMasteries: [makeMastery({ competencyId: 'comp-1' })],
      availableAtoms: [questionAtom], // no notion or counter_example
    })

    const result = remediationRule.execute(ctx)
    expect(result).toBeNull()
  })
})

describe('recallRule', () => {
  it('does not match at session start', () => {
    const ctx = makeContext({ sessionAtomsCompleted: 0 })
    expect(recallRule.condition(ctx)).toBe(false)
  })

  it('does not match at 1 or 2 atoms', () => {
    expect(recallRule.condition(makeContext({ sessionAtomsCompleted: 1 }))).toBe(false)
    expect(recallRule.condition(makeContext({ sessionAtomsCompleted: 2 }))).toBe(false)
  })

  it('matches every 3 atoms', () => {
    expect(recallRule.condition(makeContext({ sessionAtomsCompleted: 3 }))).toBe(true)
    expect(recallRule.condition(makeContext({ sessionAtomsCompleted: 6 }))).toBe(true)
    expect(recallRule.condition(makeContext({ sessionAtomsCompleted: 9 }))).toBe(true)
  })

  it('selects a recall-type atom', () => {
    const recallAtom = makeAtom({ id: 'atom-recall', type: 'recall', competency_id: 'comp-1' })
    const ctx = makeContext({
      sessionAtomsCompleted: 3,
      availableAtoms: [recallAtom],
      competencyMasteries: [makeMastery({ competencyId: 'comp-1', lastActivity: '2025-06-15' })],
    })

    const result = recallRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.atomId).toBe('atom-recall')
    expect(result!.action).toBe('recall')
  })

  it('returns null if no recall atoms available', () => {
    const ctx = makeContext({
      sessionAtomsCompleted: 3,
      availableAtoms: [makeAtom({ type: 'question' })],
      competencyMasteries: [makeMastery({ lastActivity: '2025-06-15' })],
    })

    const result = recallRule.execute(ctx)
    expect(result).toBeNull()
  })
})

describe('deepenRule', () => {
  it('matches when a competency is between 30-70', () => {
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ level: 50 })],
    })
    expect(deepenRule.condition(ctx)).toBe(true)
  })

  it('does not match when all competencies are below 30', () => {
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ level: 20 })],
    })
    expect(deepenRule.condition(ctx)).toBe(false)
  })

  it('does not match when all competencies are above 70', () => {
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ level: 80 })],
    })
    expect(deepenRule.condition(ctx)).toBe(false)
  })

  it('selects a question/case_study/simulation atom', () => {
    const qAtom = makeAtom({ id: 'atom-q', type: 'question', difficulty: 5, competency_id: 'comp-1' })
    const nAtom = makeAtom({ id: 'atom-n', type: 'notion', difficulty: 2, competency_id: 'comp-1' })
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ competencyId: 'comp-1', level: 50 })],
      availableAtoms: [nAtom, qAtom],
    })

    const result = deepenRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.atomId).toBe('atom-q')
    expect(result!.action).toBe('deepen')
  })

  it('targets the competency closest to mastery', () => {
    const m1 = makeMastery({ competencyId: 'comp-1', level: 35 })
    const m2 = makeMastery({ competencyId: 'comp-2', level: 65 })
    const atom1 = makeAtom({ id: 'a1', type: 'question', competency_id: 'comp-1' })
    const atom2 = makeAtom({ id: 'a2', type: 'question', competency_id: 'comp-2' })
    const ctx = makeContext({
      competencyMasteries: [m1, m2],
      availableAtoms: [atom1, atom2],
    })

    const result = deepenRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.competencyId).toBe('comp-2') // Highest level in range
  })
})

describe('challengeRule', () => {
  it('matches when a competency is >= 70', () => {
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ level: 75 })],
    })
    expect(challengeRule.condition(ctx)).toBe(true)
  })

  it('does not match when all competencies are below 70', () => {
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ level: 65 })],
    })
    expect(challengeRule.condition(ctx)).toBe(false)
  })

  it('selects a challenge/case_study/simulation atom', () => {
    const challengeAtom = makeAtom({
      id: 'atom-challenge',
      type: 'real_challenge',
      competency_id: 'comp-1',
    })
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ competencyId: 'comp-1', level: 80 })],
      availableAtoms: [challengeAtom],
    })

    const result = challengeRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.atomId).toBe('atom-challenge')
    expect(result!.action).toBe('challenge')
  })
})

describe('introduceNewRule', () => {
  it('matches when uncompleted atoms exist', () => {
    const ctx = makeContext({
      availableAtoms: [makeAtom({ id: 'a1' })],
      completedAtomIds: [],
    })
    expect(introduceNewRule.condition(ctx)).toBe(true)
  })

  it('does not match when all atoms are completed', () => {
    const ctx = makeContext({
      availableAtoms: [makeAtom({ id: 'a1' })],
      completedAtomIds: ['a1'],
    })
    expect(introduceNewRule.condition(ctx)).toBe(false)
  })

  it('prioritizes notions over questions', () => {
    const notion = makeAtom({ id: 'notion-1', type: 'notion', difficulty: 1, competency_id: 'comp-1' })
    const question = makeAtom({ id: 'q-1', type: 'question', difficulty: 1, competency_id: 'comp-1' })
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ competencyId: 'comp-1', level: 0 })],
      availableAtoms: [question, notion], // question first in array
    })

    const result = introduceNewRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.atomId).toBe('notion-1') // notion selected despite being second
  })

  it('targets the weakest competency first', () => {
    const m1 = makeMastery({ competencyId: 'comp-1', level: 40 })
    const m2 = makeMastery({ competencyId: 'comp-2', level: 10 })
    const a1 = makeAtom({ id: 'a1', type: 'notion', competency_id: 'comp-1' })
    const a2 = makeAtom({ id: 'a2', type: 'notion', competency_id: 'comp-2' })
    const ctx = makeContext({
      competencyMasteries: [m1, m2],
      availableAtoms: [a1, a2],
    })

    const result = introduceNewRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.competencyId).toBe('comp-2') // weakest
  })

  it('skips already completed atoms', () => {
    const a1 = makeAtom({ id: 'a1', type: 'notion', competency_id: 'comp-1' })
    const a2 = makeAtom({ id: 'a2', type: 'question', competency_id: 'comp-1' })
    const ctx = makeContext({
      competencyMasteries: [makeMastery({ competencyId: 'comp-1', level: 0 })],
      availableAtoms: [a1, a2],
      completedAtomIds: ['a1'],
    })

    const result = introduceNewRule.execute(ctx)
    expect(result).not.toBeNull()
    expect(result!.atomId).toBe('a2')
  })
})

describe('rule pipeline integration', () => {
  it('review_due takes precedence over all other rules', () => {
    const ctx = makeContext({
      dueCards: [makeFSRSCard({ atom_id: 'due-atom' })],
      competencyMasteries: [makeMastery({ competencyId: 'comp-1', level: 50 })],
      availableAtoms: [makeAtom({ id: 'new-atom' })],
      errorPatterns: { 'comp-1': ['err', 'err', 'err'] },
    })

    // Go through rules in order like the engine does
    for (const rule of DEFAULT_RULES) {
      if (rule.condition(ctx)) {
        const result = rule.execute(ctx)
        if (result) {
          expect(result.action).toBe('review_due')
          return
        }
      }
    }
    throw new Error('No rule matched')
  })

  it('falls back to introduce_new when nothing else matches', () => {
    const ctx = makeContext({
      dueCards: [],
      competencyMasteries: [makeMastery({ competencyId: 'comp-1', level: 10 })],
      availableAtoms: [makeAtom({ id: 'new-atom', type: 'notion', competency_id: 'comp-1' })],
      completedAtomIds: [],
      errorPatterns: {},
      sessionAtomsCompleted: 0,
    })

    let matched: string | null = null
    for (const rule of DEFAULT_RULES) {
      if (rule.condition(ctx)) {
        const result = rule.execute(ctx)
        if (result) {
          matched = result.action
          break
        }
      }
    }

    expect(matched).toBe('introduce_new')
  })
})
