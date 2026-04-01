'use client'

import { Check, TrendingUp, ArrowRight, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/shared/mascot'
import { cn } from '@/lib/utils'

interface SimulationDebriefProps {
  score: number
  strengths: string[]
  improvements: string[]
  summary: string
  exchangeCount: number
  onContinue: () => void
  isLoading?: boolean
}

export function SimulationDebrief({
  score,
  strengths,
  improvements,
  summary,
  exchangeCount,
  onContinue,
  isLoading,
}: SimulationDebriefProps) {
  const isGood = score >= 60

  return (
    <div className="space-y-4 animate-slide-up">
      <Mascot
        mood={isGood ? 'celebrating' : 'encouraging'}
        size="lg"
        animate
      />

      {/* Score card */}
      <div className={cn(
        'rounded-2xl p-5 text-center border',
        isGood
          ? 'bg-brand-green-soft border-brand-green/20'
          : 'bg-brand-orange-soft border-brand-orange/20'
      )}>
        <p className="text-sm font-medium text-muted-foreground mb-1">Score de simulation</p>
        <p className="text-4xl font-bold" style={{
          color: score >= 70 ? '#69e094' : score >= 40 ? '#ffc940' : '#f47b6a'
        }}>
          {score}<span className="text-lg text-muted-foreground">/100</span>
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          <MessageSquare className="h-3 w-3 inline mr-1" />
          {exchangeCount} échanges
        </p>
      </div>

      {/* Summary */}
      <div className="bg-card rounded-2xl p-4 border">
        <p className="text-sm leading-relaxed">{summary}</p>
      </div>

      {/* Strengths */}
      {strengths.length > 0 && (
        <div className="bg-brand-green-soft rounded-2xl p-4 border border-brand-green/20">
          <p className="text-xs font-semibold text-brand-green mb-2 flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" /> Points forts
          </p>
          <ul className="space-y-1.5">
            {strengths.map((s, i) => (
              <li key={i} className="text-sm text-foreground/80 flex items-start gap-2">
                <span className="text-brand-green mt-1">•</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvements */}
      {improvements.length > 0 && (
        <div className="bg-brand-orange-soft rounded-2xl p-4 border border-brand-orange/20">
          <p className="text-xs font-semibold text-brand-orange mb-2 flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" /> Axes d'amélioration
          </p>
          <ul className="space-y-1.5">
            {improvements.map((s, i) => (
              <li key={i} className="text-sm text-foreground/80 flex items-start gap-2">
                <span className="text-brand-orange mt-1">•</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button
        onClick={onContinue}
        disabled={isLoading}
        className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90"
      >
        Continuer <ArrowRight className="h-4 w-4 ml-2" />
      </Button>
    </div>
  )
}
