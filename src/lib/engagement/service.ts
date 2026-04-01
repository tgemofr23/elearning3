/**
 * Engagement Engine - Streaks, XP, niveaux, défis, achievements
 *
 * Motivation intrinsèque : progression visible, contrôle, utilité
 * Motivation extrinsèque légère : streaks, niveaux, défis, micro-récompenses
 */

import { createClient } from '@/lib/supabase/server'

// --- Types ---

export interface StreakData {
  currentStreak: number
  longestStreak: number
  lastActivityDate: string | null
  streakAlive: boolean
}

export interface XPEvent {
  type: 'atom_completed' | 'streak_continued' | 'challenge_completed' | 'mastery_reached' | 'perfect_score'
  xp: number
  label: string
}

export type MasteryLevel = 'novice' | 'apprentice' | 'competent' | 'proficient' | 'expert'

export interface WeeklyChallengeData {
  id: string
  description: string
  target: number
  progress: number
  type: 'atoms' | 'streak' | 'score' | 'sessions'
  reward: number // XP reward
  completed: boolean
  weekStart: string
}

export interface Achievement {
  id: string
  type: string
  label: string
  description: string
  icon: string
  earnedAt: string
}

// --- Constants ---

const MASTERY_LEVELS: { level: MasteryLevel; minScore: number; label: string; color: string }[] = [
  { level: 'novice', minScore: 0, label: 'Novice', color: '#d1d5db' },
  { level: 'apprentice', minScore: 20, label: 'Apprenti', color: '#7ab8f2' },
  { level: 'competent', minScore: 45, label: 'Compétent', color: '#b177ed' },
  { level: 'proficient', minScore: 70, label: 'Confirmé', color: '#ff7b03' },
  { level: 'expert', minScore: 90, label: 'Expert', color: '#69e094' },
]

const XP_VALUES = {
  atom_completed: 10,
  atom_completed_high_score: 15, // score >= 80
  atom_completed_perfect: 25,    // score === 100
  streak_day: 5,
  streak_milestone_7: 50,
  streak_milestone_30: 200,
  challenge_completed: 30,
  mastery_reached: 100,
}

// --- Service ---

export class EngagementService {

  // ========== STREAKS ==========

  async getStreak(userId: string): Promise<StreakData> {
    const supabase = await createClient()

    const { data } = await supabase
      .from('user_streaks')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (!data) {
      return {
        currentStreak: 0,
        longestStreak: 0,
        lastActivityDate: null,
        streakAlive: false,
      }
    }

    const streak = data as {
      current_streak: number
      longest_streak: number
      last_activity_date: string
    }

    // Vérifier si le streak est encore vivant
    const lastDate = new Date(streak.last_activity_date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    lastDate.setHours(0, 0, 0, 0)
    const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))

    return {
      currentStreak: diffDays <= 1 ? streak.current_streak : 0,
      longestStreak: streak.longest_streak,
      lastActivityDate: streak.last_activity_date,
      streakAlive: diffDays <= 1,
    }
  }

  async updateStreak(userId: string): Promise<{ streakData: StreakData; xpEvents: XPEvent[] }> {
    const supabase = await createClient()
    const xpEvents: XPEvent[] = []

    const { data: existing } = await supabase
      .from('user_streaks')
      .select('*')
      .eq('user_id', userId)
      .single()

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayStr = today.toISOString().split('T')[0]

    if (!existing) {
      // Premier streak
      await supabase.from('user_streaks').insert({
        user_id: userId,
        current_streak: 1,
        longest_streak: 1,
        last_activity_date: todayStr,
      })

      xpEvents.push({ type: 'streak_continued', xp: XP_VALUES.streak_day, label: 'Streak démarré !' })

      return {
        streakData: { currentStreak: 1, longestStreak: 1, lastActivityDate: todayStr, streakAlive: true },
        xpEvents,
      }
    }

    const streak = existing as {
      id: string
      current_streak: number
      longest_streak: number
      last_activity_date: string
    }

    const lastDate = new Date(streak.last_activity_date)
    lastDate.setHours(0, 0, 0, 0)
    const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      // Déjà actif aujourd'hui, pas de changement
      return {
        streakData: {
          currentStreak: streak.current_streak,
          longestStreak: streak.longest_streak,
          lastActivityDate: streak.last_activity_date,
          streakAlive: true,
        },
        xpEvents: [],
      }
    }

    let newStreak: number
    if (diffDays === 1) {
      // Streak continue !
      newStreak = streak.current_streak + 1
      xpEvents.push({ type: 'streak_continued', xp: XP_VALUES.streak_day, label: `${newStreak} jours d'affilée !` })

      // Milestones
      if (newStreak === 7) {
        xpEvents.push({ type: 'streak_continued', xp: XP_VALUES.streak_milestone_7, label: 'Streak de 7 jours !' })
      } else if (newStreak === 30) {
        xpEvents.push({ type: 'streak_continued', xp: XP_VALUES.streak_milestone_30, label: 'Streak de 30 jours !' })
      }
    } else {
      // Streak cassé
      newStreak = 1
      xpEvents.push({ type: 'streak_continued', xp: XP_VALUES.streak_day, label: 'Nouveau streak !' })
    }

    const newLongest = Math.max(streak.longest_streak, newStreak)

    await supabase
      .from('user_streaks')
      .update({
        current_streak: newStreak,
        longest_streak: newLongest,
        last_activity_date: todayStr,
      })
      .eq('id', streak.id)

    return {
      streakData: {
        currentStreak: newStreak,
        longestStreak: newLongest,
        lastActivityDate: todayStr,
        streakAlive: true,
      },
      xpEvents,
    }
  }

  // ========== XP ==========

  calculateXPForAtom(score: number, atomType: string): XPEvent[] {
    const events: XPEvent[] = []

    if (atomType === 'notion') {
      events.push({ type: 'atom_completed', xp: 5, label: 'Notion lue' })
    } else if (score === 100) {
      events.push({ type: 'perfect_score', xp: XP_VALUES.atom_completed_perfect, label: 'Score parfait !' })
    } else if (score >= 80) {
      events.push({ type: 'atom_completed', xp: XP_VALUES.atom_completed_high_score, label: 'Bonne performance !' })
    } else {
      events.push({ type: 'atom_completed', xp: XP_VALUES.atom_completed, label: 'Atome complété' })
    }

    return events
  }

  async addXP(userId: string, xp: number, source: string): Promise<number> {
    const supabase = await createClient()

    // Log XP event
    await supabase.from('learning_events').insert({
      user_id: userId,
      event_type: 'xp_earned',
      payload: { xp, source },
    })

    // Get current total (from events)
    const { data } = await supabase
      .from('learning_events')
      .select('payload')
      .eq('user_id', userId)
      .eq('event_type', 'xp_earned')

    const totalXP = (data || []).reduce((sum, e) => {
      const payload = e.payload as { xp?: number }
      return sum + (payload?.xp || 0)
    }, 0)

    return totalXP
  }

  async getTotalXP(userId: string): Promise<number> {
    const supabase = await createClient()

    const { data } = await supabase
      .from('learning_events')
      .select('payload')
      .eq('user_id', userId)
      .eq('event_type', 'xp_earned')

    return (data || []).reduce((sum, e) => {
      const payload = e.payload as { xp?: number }
      return sum + (payload?.xp || 0)
    }, 0)
  }

  // ========== MASTERY LEVELS ==========

  getMasteryLevel(score: number): { level: MasteryLevel; label: string; color: string; progress: number } {
    let current = MASTERY_LEVELS[0]
    let next = MASTERY_LEVELS[1]

    for (let i = MASTERY_LEVELS.length - 1; i >= 0; i--) {
      if (score >= MASTERY_LEVELS[i].minScore) {
        current = MASTERY_LEVELS[i]
        next = MASTERY_LEVELS[i + 1] || current
        break
      }
    }

    const rangeMin = current.minScore
    const rangeMax = next ? next.minScore : 100
    const progress = rangeMax > rangeMin
      ? Math.round(((score - rangeMin) / (rangeMax - rangeMin)) * 100)
      : 100

    return {
      level: current.level,
      label: current.label,
      color: current.color,
      progress: Math.min(progress, 100),
    }
  }

  // ========== WEEKLY CHALLENGES ==========

  async getWeeklyChallenge(userId: string): Promise<WeeklyChallengeData | null> {
    const supabase = await createClient()

    // Début de la semaine (lundi)
    const now = new Date()
    const dayOfWeek = now.getDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
    const monday = new Date(now)
    monday.setDate(now.getDate() + mondayOffset)
    monday.setHours(0, 0, 0, 0)
    const weekStart = monday.toISOString().split('T')[0]

    const { data } = await supabase
      .from('weekly_challenges')
      .select('*')
      .eq('user_id', userId)
      .eq('week_start', weekStart)
      .single()

    if (data) {
      const challenge = data as {
        id: string
        challenge: { description: string; type: string; reward: number }
        progress: number
        target: number
        week_start: string
      }
      return {
        id: challenge.id,
        description: challenge.challenge.description,
        target: challenge.target,
        progress: challenge.progress,
        type: challenge.challenge.type as WeeklyChallengeData['type'],
        reward: challenge.challenge.reward,
        completed: challenge.progress >= challenge.target,
        weekStart: challenge.week_start,
      }
    }

    // Créer un nouveau défi hebdomadaire
    const challenges = [
      { description: 'Complète 10 atomes cette semaine', type: 'atoms', target: 10, reward: 50 },
      { description: 'Maintiens un streak de 5 jours', type: 'streak', target: 5, reward: 75 },
      { description: 'Obtiens un score moyen de 80+', type: 'score', target: 80, reward: 60 },
      { description: 'Fais 3 sessions cette semaine', type: 'sessions', target: 3, reward: 40 },
    ]

    const chosen = challenges[Math.floor(Math.random() * challenges.length)]

    const { data: newChallenge, error } = await supabase
      .from('weekly_challenges')
      .insert({
        user_id: userId,
        challenge: { description: chosen.description, type: chosen.type, reward: chosen.reward },
        progress: 0,
        target: chosen.target,
        week_start: weekStart,
      })
      .select()
      .single()

    if (error || !newChallenge) return null

    const nc = newChallenge as { id: string }
    return {
      id: nc.id,
      description: chosen.description,
      target: chosen.target,
      progress: 0,
      type: chosen.type as WeeklyChallengeData['type'],
      reward: chosen.reward,
      completed: false,
      weekStart,
    }
  }

  async updateChallengeProgress(userId: string, type: string, value: number): Promise<void> {
    const supabase = await createClient()

    const now = new Date()
    const dayOfWeek = now.getDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
    const monday = new Date(now)
    monday.setDate(now.getDate() + mondayOffset)
    monday.setHours(0, 0, 0, 0)
    const weekStart = monday.toISOString().split('T')[0]

    const { data } = await supabase
      .from('weekly_challenges')
      .select('*')
      .eq('user_id', userId)
      .eq('week_start', weekStart)
      .single()

    if (!data) return

    const challenge = data as {
      id: string
      challenge: { type: string }
      progress: number
      target: number
    }

    if (challenge.challenge.type !== type) return

    await supabase
      .from('weekly_challenges')
      .update({ progress: Math.min(challenge.progress + value, challenge.target) })
      .eq('id', challenge.id)
  }

  // ========== ACHIEVEMENTS ==========

  async getAchievements(userId: string): Promise<Achievement[]> {
    const supabase = await createClient()

    const { data } = await supabase
      .from('user_achievements')
      .select('*')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })

    if (!data) return []

    return (data as Array<{
      id: string
      achievement_type: string
      data: { label: string; description: string; icon: string }
      earned_at: string
    }>).map(a => ({
      id: a.id,
      type: a.achievement_type,
      label: a.data.label,
      description: a.data.description,
      icon: a.data.icon,
      earnedAt: a.earned_at,
    }))
  }

  async checkAndAwardAchievements(userId: string, context: {
    totalAtoms?: number
    currentStreak?: number
    masteryLevel?: number
  }): Promise<Achievement[]> {
    const supabase = await createClient()
    const awarded: Achievement[] = []

    const achievementDefs = [
      { type: 'first_atom', condition: () => context.totalAtoms === 1, label: 'Premier pas', description: 'Complète ton premier atome', icon: '🎯' },
      { type: 'atoms_10', condition: () => (context.totalAtoms || 0) >= 10, label: 'Explorateur', description: 'Complète 10 atomes', icon: '🔍' },
      { type: 'atoms_50', condition: () => (context.totalAtoms || 0) >= 50, label: 'Chercheur', description: 'Complète 50 atomes', icon: '🔬' },
      { type: 'streak_3', condition: () => (context.currentStreak || 0) >= 3, label: 'Régulier', description: '3 jours de suite', icon: '🔥' },
      { type: 'streak_7', condition: () => (context.currentStreak || 0) >= 7, label: 'Déterminé', description: '7 jours de suite', icon: '💪' },
      { type: 'streak_30', condition: () => (context.currentStreak || 0) >= 30, label: 'Inarrêtable', description: '30 jours de suite', icon: '🏆' },
      { type: 'mastery_50', condition: () => (context.masteryLevel || 0) >= 50, label: 'Demi-maître', description: 'Atteins 50% de maîtrise globale', icon: '⭐' },
    ]

    // Vérifier les achievements existants
    const { data: existing } = await supabase
      .from('user_achievements')
      .select('achievement_type')
      .eq('user_id', userId)

    const existingTypes = new Set((existing || []).map((a: { achievement_type: string }) => a.achievement_type))

    for (const def of achievementDefs) {
      if (!existingTypes.has(def.type) && def.condition()) {
        const { data: newAchievement } = await supabase
          .from('user_achievements')
          .insert({
            user_id: userId,
            achievement_type: def.type,
            data: { label: def.label, description: def.description, icon: def.icon },
          })
          .select()
          .single()

        if (newAchievement) {
          const na = newAchievement as { id: string; earned_at: string }
          awarded.push({
            id: na.id,
            type: def.type,
            label: def.label,
            description: def.description,
            icon: def.icon,
            earnedAt: na.earned_at,
          })
        }
      }
    }

    return awarded
  }

  // ========== FULL ENGAGEMENT SNAPSHOT ==========

  async getSnapshot(userId: string) {
    const [streak, totalXP, challenge, achievements] = await Promise.all([
      this.getStreak(userId),
      this.getTotalXP(userId),
      this.getWeeklyChallenge(userId),
      this.getAchievements(userId),
    ])

    const level = this.getMasteryLevel(0) // Will be overridden with actual mastery

    return {
      streak,
      totalXP,
      challenge,
      achievements,
      level,
    }
  }
}

export const engagementService = new EngagementService()
