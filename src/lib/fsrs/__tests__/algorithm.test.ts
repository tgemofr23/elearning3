import { describe, it, expect } from 'vitest'
import { FSRS, retrievability, nextInterval, DEFAULT_WEIGHTS, DEFAULT_PARAMETERS } from '../algorithm'

// --- Helper to create a card-like object ---
function makeCard(overrides: Record<string, unknown> = {}) {
  return {
    stability: 0,
    difficulty: 0,
    state: 'new' as const,
    reps: 0,
    lapses: 0,
    last_review: null as string | null,
    ...overrides,
  }
}

const NOW = new Date('2025-06-15T10:00:00Z')

describe('retrievability', () => {
  it('returns 1.0 when elapsedDays = 0', () => {
    expect(retrievability(5, 0)).toBeCloseTo(1.0)
  })

  it('returns 0 when stability <= 0', () => {
    expect(retrievability(0, 5)).toBe(0)
    expect(retrievability(-1, 5)).toBe(0)
  })

  it('decreases as elapsed days increase', () => {
    const r1 = retrievability(5, 1)
    const r5 = retrievability(5, 5)
    const r30 = retrievability(5, 30)
    expect(r1).toBeGreaterThan(r5)
    expect(r5).toBeGreaterThan(r30)
  })

  it('is higher with greater stability', () => {
    const rLow = retrievability(2, 10)
    const rHigh = retrievability(20, 10)
    expect(rHigh).toBeGreaterThan(rLow)
  })

  it('returns ~0.9 at the optimal interval for 90% retention target', () => {
    const stability = 10
    const interval = nextInterval(stability, 0.9)
    const r = retrievability(stability, interval)
    expect(r).toBeCloseTo(0.9, 1)
  })
})

describe('nextInterval', () => {
  it('returns at least 1 day', () => {
    expect(nextInterval(0.01, 0.9)).toBe(1)
  })

  it('increases with stability', () => {
    const i1 = nextInterval(2, 0.9)
    const i2 = nextInterval(10, 0.9)
    const i3 = nextInterval(50, 0.9)
    expect(i2).toBeGreaterThan(i1)
    expect(i3).toBeGreaterThan(i2)
  })

  it('returns shorter intervals for higher retention targets', () => {
    const i90 = nextInterval(10, 0.9)
    const i95 = nextInterval(10, 0.95)
    expect(i95).toBeLessThan(i90)
  })
})

describe('FSRS', () => {
  const fsrs = new FSRS()

  describe('new cards', () => {
    it('schedules a new card rated Again to learning state', () => {
      const card = makeCard()
      const result = fsrs.schedule(card, 1, NOW)

      expect(result.state).toBe('learning')
      expect(result.reps).toBe(0)
      expect(result.lapses).toBe(0)
      expect(result.stability).toBeGreaterThan(0)
      expect(result.difficulty).toBeGreaterThan(0)
      // Due date should be ~1 minute from now
      expect(result.due_date.getTime() - NOW.getTime()).toBeLessThanOrEqual(2 * 60 * 1000)
    })

    it('schedules a new card rated Good to review state', () => {
      const card = makeCard()
      const result = fsrs.schedule(card, 3, NOW)

      expect(result.state).toBe('review')
      expect(result.reps).toBe(1)
      expect(result.lapses).toBe(0)
      // Due date should be in the future (at least 1 day)
      const daysUntilDue = (result.due_date.getTime() - NOW.getTime()) / (1000 * 60 * 60 * 24)
      expect(daysUntilDue).toBeGreaterThanOrEqual(1)
    })

    it('schedules a new card rated Easy with longer interval than Good', () => {
      const card = makeCard()
      const rGood = fsrs.schedule(card, 3, NOW)
      const rEasy = fsrs.schedule(card, 4, NOW)

      expect(rEasy.due_date.getTime()).toBeGreaterThan(rGood.due_date.getTime())
    })

    it('sets initial stability from weights for each rating', () => {
      for (const rating of [1, 2, 3, 4] as const) {
        const result = fsrs.schedule(makeCard(), rating, NOW)
        expect(result.stability).toBeGreaterThan(0)
      }
    })

    it('sets initial difficulty clamped between 1-10', () => {
      for (const rating of [1, 2, 3, 4] as const) {
        const result = fsrs.schedule(makeCard(), rating, NOW)
        expect(result.difficulty).toBeGreaterThanOrEqual(1)
        expect(result.difficulty).toBeLessThanOrEqual(10)
      }
    })
  })

  describe('learning cards', () => {
    it('stays in learning when rated Again', () => {
      const card = makeCard({ state: 'learning', stability: 1, difficulty: 5 })
      const result = fsrs.schedule(card, 1, NOW)

      expect(result.state).toBe('learning')
      // Due in ~5 minutes
      const minutesUntilDue = (result.due_date.getTime() - NOW.getTime()) / (1000 * 60)
      expect(minutesUntilDue).toBeCloseTo(5, 0)
    })

    it('graduates to review when rated Good', () => {
      const card = makeCard({ state: 'learning', stability: 1, difficulty: 5 })
      const result = fsrs.schedule(card, 3, NOW)

      expect(result.state).toBe('review')
      expect(result.reps).toBe(1)
    })
  })

  describe('review cards', () => {
    const reviewCard = makeCard({
      state: 'review',
      stability: 10,
      difficulty: 5,
      reps: 3,
      lapses: 0,
      last_review: new Date('2025-06-05T10:00:00Z').toISOString(), // 10 days ago
    })

    it('moves to relearning when rated Again (lapse)', () => {
      const result = fsrs.schedule(reviewCard, 1, NOW)

      expect(result.state).toBe('relearning')
      expect(result.lapses).toBe(1)
      expect(result.reps).toBe(3) // reps unchanged
    })

    it('stays in review when rated Good', () => {
      const result = fsrs.schedule(reviewCard, 3, NOW)

      expect(result.state).toBe('review')
      expect(result.reps).toBe(4)
      expect(result.lapses).toBe(0)
    })

    it('increases stability after successful recall', () => {
      const result = fsrs.schedule(reviewCard, 3, NOW)

      expect(result.stability).toBeGreaterThan(Number(reviewCard.stability))
    })

    it('decreases stability after a lapse', () => {
      const result = fsrs.schedule(reviewCard, 1, NOW)

      expect(result.stability).toBeLessThan(Number(reviewCard.stability))
    })

    it('gives longer interval for Easy than Good', () => {
      const rGood = fsrs.schedule(reviewCard, 3, NOW)
      const rEasy = fsrs.schedule(reviewCard, 4, NOW)

      expect(rEasy.due_date.getTime()).toBeGreaterThan(rGood.due_date.getTime())
    })

    it('gives shorter interval for Hard than Good', () => {
      const rHard = fsrs.schedule(reviewCard, 2, NOW)
      const rGood = fsrs.schedule(reviewCard, 3, NOW)

      expect(rHard.due_date.getTime()).toBeLessThan(rGood.due_date.getTime())
    })

    it('respects maximum_interval', () => {
      const fsrsLimited = new FSRS({ maximum_interval: 30 })
      const easyCard = makeCard({
        state: 'review',
        stability: 100,
        difficulty: 1,
        reps: 10,
        lapses: 0,
        last_review: NOW.toISOString(),
      })

      const result = fsrsLimited.schedule(easyCard, 4, NOW)
      const daysUntilDue = (result.due_date.getTime() - NOW.getTime()) / (1000 * 60 * 60 * 24)
      expect(daysUntilDue).toBeLessThanOrEqual(31)
    })
  })

  describe('relearning cards', () => {
    const relearningCard = makeCard({
      state: 'relearning',
      stability: 2,
      difficulty: 6,
      reps: 3,
      lapses: 1,
    })

    it('stays in relearning when rated Again', () => {
      const result = fsrs.schedule(relearningCard, 1, NOW)
      expect(result.state).toBe('relearning')
    })

    it('graduates to review when rated Good', () => {
      const result = fsrs.schedule(relearningCard, 3, NOW)
      expect(result.state).toBe('review')
    })
  })

  describe('getRetrievability', () => {
    it('returns 0 when no last review', () => {
      const card = makeCard({ stability: 10, last_review: null })
      expect(fsrs.getRetrievability(card)).toBe(0)
    })

    it('returns close to 1.0 for recent review', () => {
      const card = makeCard({
        stability: 10,
        last_review: new Date(Date.now() - 60 * 1000).toISOString(), // 1 minute ago
      })
      expect(fsrs.getRetrievability(card)).toBeGreaterThan(0.99)
    })
  })

  describe('custom parameters', () => {
    it('accepts custom request_retention', () => {
      const fsrs95 = new FSRS({ request_retention: 0.95 })
      const fsrs80 = new FSRS({ request_retention: 0.80 })

      const card = makeCard()
      const r95 = fsrs95.schedule(card, 3, NOW)
      const r80 = fsrs80.schedule(card, 3, NOW)

      // Higher retention → shorter interval
      expect(r95.due_date.getTime()).toBeLessThanOrEqual(r80.due_date.getTime())
    })

    it('falls back to default weights if wrong length', () => {
      const fsrsBad = new FSRS({ w: [1, 2, 3] }) // wrong length
      const result = fsrsBad.schedule(makeCard(), 3, NOW)
      // Should still work with default weights
      expect(result.stability).toBeGreaterThan(0)
    })
  })
})
