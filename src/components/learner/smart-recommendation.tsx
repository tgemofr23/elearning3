'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, Play, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Recommendation {
  mode: 'quick' | 'sprint' | 'practice'
  reason: string
  competencyTitle?: string
  competencyId?: string
}

interface SmartRecommendationProps {
  dueCards: number
  mastery: number
  totalAtoms: number
  className?: string
  courseId?: string | null
}

export function SmartRecommendationCard({ dueCards, mastery, totalAtoms, className, courseId }: SmartRecommendationProps) {
  const router = useRouter()
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null)

  useEffect(() => {
    // Smart recommendation logic (client-side for now)
    if (dueCards > 5) {
      setRecommendation({
        mode: 'sprint',
        reason: `Tu as ${dueCards} révisions en attente — un sprint rapide pour ancrer tes acquis`,
      })
    } else if (totalAtoms === 0) {
      setRecommendation({
        mode: 'practice',
        reason: 'Commence par une session découverte pour explorer le contenu',
      })
    } else if (mastery < 30) {
      setRecommendation({
        mode: 'sprint',
        reason: 'Un sprint ciblé sur tes points faibles pour progresser rapidement',
      })
    } else if (mastery >= 70) {
      setRecommendation({
        mode: 'practice',
        reason: 'Tu maîtrises bien — approfondis avec une session complète',
      })
    } else {
      setRecommendation({
        mode: 'sprint',
        reason: 'Continue sur ta lancée avec un sprint de révision',
      })
    }
  }, [dueCards, mastery, totalAtoms])

  if (!recommendation) return null

  const handleLaunch = () => {
    const searchParams = new URLSearchParams()
    if (recommendation.competencyId) searchParams.set('competency', recommendation.competencyId)
    if (courseId) searchParams.set('course', courseId)
    const qs = searchParams.toString()
    router.push(`/session/${recommendation.mode}${qs ? `?${qs}` : ''}`)
  }

  return (
    <div className={cn(
      'rounded-3xl p-5 relative overflow-hidden border-2 border-brand-orange/20',
      className
    )} style={{ background: 'linear-gradient(135deg, #fff8f0 0%, #fff3e0 50%, #ffe8cc 100%)' }}>
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-5 w-5 text-brand-orange" />
          <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">Pour toi maintenant</span>
        </div>

        <p className="text-sm text-gray-700 leading-relaxed mb-4">
          {recommendation.reason}
        </p>

        <Button
          onClick={handleLaunch}
          className="w-full rounded-2xl h-11 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90"
        >
          <Play className="h-4 w-4 mr-2" />
          C'est parti !
        </Button>
      </div>

      {/* Decorative */}
      <div className="absolute right-3 top-3 opacity-10">
        <Sparkles className="h-16 w-16 text-brand-orange" />
      </div>
    </div>
  )
}
