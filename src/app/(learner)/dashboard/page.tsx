'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Flame, Star, Brain, ChevronRight, Trophy, Clock, Target } from 'lucide-react'
import { Mascot } from '@/components/shared/mascot'
import { SmartRecommendationCard } from '@/components/learner/smart-recommendation'
import { QuickSessionBar } from '@/components/learner/quick-session-bar'
import { InsightsCard } from '@/components/learner/insights-card'
import { useCourse } from '@/hooks/use-course'

interface LearnerPersonaData {
  display_name?: string
  profession?: string
  learning_goal?: string
}

interface LearnerData {
  profile: {
    motivation_score: number
    avg_session_duration: number
    learner_persona?: LearnerPersonaData
  }
  globalStats: {
    totalSessions: number
    totalAtomsCompleted: number
    currentStreak: number
    overallMastery: number
  }
  reviewStats: {
    due: number
    total: number
    new: number
  }
  onboardingComplete?: boolean
}

interface EngagementData {
  streak: {
    currentStreak: number
    longestStreak: number
    streakAlive: boolean
  }
  totalXP: number
  challenge: {
    description: string
    target: number
    progress: number
    reward: number
    completed: boolean
  } | null
}

export default function DashboardPage() {
  const router = useRouter()
  const { activeCourseId } = useCourse()
  const [data, setData] = useState<LearnerData | null>(null)
  const [engagement, setEngagement] = useState<EngagementData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const courseParam = activeCourseId ? `?courseId=${activeCourseId}` : ''
    Promise.all([
      fetch(`/api/learner/profile${courseParam}`).then(r => r.ok ? r.json() : null),
      fetch('/api/learner/engagement').then(r => r.ok ? r.json() : null),
    ]).then(([profileData, engagementData]) => {
      if (profileData) {
        // Redirect first-time users to onboarding
        if (profileData.onboardingComplete === false) {
          router.replace('/onboarding')
          return
        }
        setData(profileData)
      }
      if (engagementData) setEngagement(engagementData)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [router, activeCourseId])

  const streak = engagement?.streak?.currentStreak || data?.globalStats?.currentStreak || 0
  const mastery = data?.globalStats?.overallMastery || 0
  const dueCards = data?.reviewStats?.due || 0
  const totalAtoms = data?.globalStats?.totalAtomsCompleted || 0
  const totalXP = engagement?.totalXP || 0

  // Mascot mood + contextual message
  const getMascotState = () => {
    if (totalAtoms === 0) return { mood: 'neutral' as const, message: 'Prêt à commencer ton apprentissage ?' }
    if (streak >= 7) return { mood: 'celebrating' as const, message: `${streak} jours d'affilée, impressionnant !` }
    if (dueCards > 5) return { mood: 'encouraging' as const, message: `${dueCards} révisions en attente — un petit sprint ?` }
    if (mastery > 70) return { mood: 'happy' as const, message: 'Tu maîtrises bien, continue comme ça !' }
    if (mastery > 30) return { mood: 'thinking' as const, message: 'Tu progresses, on approfondit ?' }
    return { mood: 'happy' as const, message: 'Continue sur ta lancée !' }
  }

  const persona = data?.profile?.learner_persona
  const displayName = persona?.display_name || ''

  const mascot = getMascotState()
  const hour = new Date().getHours()
  const greetingBase = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir'
  const greeting = displayName ? `${greetingBase} ${displayName}` : greetingBase

  return (
    <div className="px-4 pb-6 space-y-5 max-w-lg mx-auto animate-fade-in">
      {/* 1. Header — Streak + XP + Due */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-brand-orange-soft text-brand-orange rounded-full px-3 py-1 text-sm font-semibold">
            <Flame className="h-4 w-4" />
            {streak}
          </div>
          <div className="flex items-center gap-1.5 bg-brand-yellow-soft text-brand-yellow rounded-full px-3 py-1 text-sm font-semibold">
            <Star className="h-4 w-4" />
            {totalXP} XP
          </div>
        </div>
        {dueCards > 0 && (
          <div className="flex items-center gap-1.5 bg-brand-pink-soft text-brand-pink rounded-full px-3 py-1 text-sm font-semibold">
            <Clock className="h-4 w-4" />
            {dueCards} à réviser
          </div>
        )}
      </div>

      {/* 2. Greeting + Contextual Mascot */}
      <div className="flex items-center gap-4">
        <Mascot mood={mascot.mood} size="lg" />
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">{greeting} !</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {mascot.message}
          </p>
        </div>
      </div>

      {/* 3. Smart Recommendation — "Pour toi maintenant" */}
      <SmartRecommendationCard
        dueCards={dueCards}
        mastery={mastery}
        totalAtoms={totalAtoms}
        courseId={activeCourseId}
      />

      {/* 4. Quick Session Bar — "3 / 7 / 15 min" */}
      <QuickSessionBar courseId={activeCourseId} />

      {/* 5. Insights condensé */}
      <InsightsCard condensed courseId={activeCourseId} />

      {/* 6. Weekly Challenge */}
      {engagement?.challenge && !engagement.challenge.completed && (
        <div className="rounded-3xl p-5 border" style={{ background: 'linear-gradient(135deg, #e0f9ea 0%, #c5f0d5 100%)' }}>
          <div className="flex items-center gap-2 mb-3">
            <Target className="h-5 w-5 text-brand-green" />
            <span className="font-bold text-sm text-brand-green uppercase tracking-wide">Défi de la semaine</span>
          </div>
          <p className="text-sm font-medium text-gray-900 mb-3">
            {engagement.challenge.description}
          </p>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2.5 bg-white/50 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min((engagement.challenge.progress / engagement.challenge.target) * 100, 100)}%`,
                  background: 'linear-gradient(90deg, #69e094, #4dd67e)',
                }}
              />
            </div>
            <span className="text-xs font-semibold text-brand-green">
              {engagement.challenge.progress}/{engagement.challenge.target}
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">
            Récompense : +{engagement.challenge.reward} XP
          </p>
        </div>
      )}

      {/* 7. Progression globale */}
      <div className="bg-card rounded-3xl p-5 border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Trophy className="h-4 w-4 text-brand-yellow" />
            Ta progression
          </h3>
          <Link href="/competencies" className="text-sm text-brand-orange font-medium flex items-center gap-1">
            Voir tout <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="mb-4">
          <div className="flex justify-between text-sm mb-1.5">
            <span className="text-muted-foreground">Maîtrise globale</span>
            <span className="font-semibold">{mastery}%</span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-1000 ease-out"
              style={{
                width: `${Math.max(2, mastery)}%`,
                background: 'linear-gradient(90deg, #ff7b03, #ffc940)',
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-brand-orange-soft rounded-2xl p-3 text-center">
            <p className="text-2xl font-bold text-brand-orange">{streak}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Jours d&apos;affilée</p>
          </div>
          <div className="bg-brand-purple-soft rounded-2xl p-3 text-center">
            <p className="text-2xl font-bold text-brand-purple">{totalAtoms}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Atomes finis</p>
          </div>
          <div className="bg-brand-green-soft rounded-2xl p-3 text-center">
            <p className="text-2xl font-bold text-brand-green">{data?.globalStats?.totalSessions || 0}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Sessions</p>
          </div>
        </div>
      </div>

      {/* 8. Coach IA */}
      <Link href="/coach" className="block">
        <div className="rounded-3xl p-5 flex items-center gap-4" style={{ background: 'linear-gradient(135deg, #e3f0ff 0%, #c7dff7 100%)' }}>
          <div className="w-12 h-12 rounded-2xl bg-brand-blue/20 flex items-center justify-center flex-shrink-0">
            <Brain className="h-6 w-6 text-brand-blue" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">Coach IA</h3>
            <p className="text-sm text-gray-600">Pose tes questions, je t&apos;aide</p>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400" />
        </div>
      </Link>
    </div>
  )
}
