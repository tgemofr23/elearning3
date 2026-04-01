'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, Trophy, TrendingUp, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface InsightItem {
  competencyId: string
  competencyTitle: string
  level: number
  errors?: string[]
  action?: string
}

interface InsightsData {
  blockers: InsightItem[]
  strengths: InsightItem[]
  recommendations: InsightItem[]
}

interface InsightsCardProps {
  /** If true, show a condensed version (for dashboard) */
  condensed?: boolean
  className?: string
  courseId?: string | null
}

export function InsightsCard({ condensed = false, className, courseId }: InsightsCardProps) {
  const [data, setData] = useState<InsightsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const courseParam = courseId ? `?courseId=${courseId}` : ''
    fetch(`/api/learner/insights${courseParam}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setData(d) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [courseId])

  if (loading) {
    return (
      <div className={cn('rounded-2xl p-4 border bg-card flex items-center justify-center h-24', className)}>
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!data || (data.blockers.length === 0 && data.strengths.length === 0 && data.recommendations.length === 0)) {
    return null
  }

  if (condensed) {
    return (
      <div className={cn('rounded-2xl p-4 border bg-card space-y-3', className)}>
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-brand-purple" />
          Tes insights
        </h3>

        {data.blockers.length > 0 && (
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{data.blockers[0].competencyTitle}</span>
              {' '}— niveau {data.blockers[0].level}%, à retravailler
            </p>
          </div>
        )}

        {data.strengths.length > 0 && (
          <div className="flex items-start gap-2">
            <Trophy className="h-4 w-4 text-brand-green mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{data.strengths[0].competencyTitle}</span>
              {' '}— maîtrisé à {data.strengths[0].level}%
            </p>
          </div>
        )}

        {data.recommendations.length > 0 && (
          <div className="flex items-start gap-2">
            <TrendingUp className="h-4 w-4 text-brand-purple mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{data.recommendations[0].competencyTitle}</span>
              {' '}— {data.recommendations[0].action}
            </p>
          </div>
        )}
      </div>
    )
  }

  // Full version
  return (
    <div className={cn('space-y-4', className)}>
      {/* Blockers */}
      {data.blockers.length > 0 && (
        <div className="rounded-2xl p-4 border border-amber-200/50 bg-gradient-to-r from-amber-50 to-orange-50">
          <h4 className="text-xs font-semibold text-amber-700 mb-2.5 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Ce qui te bloque
          </h4>
          <div className="space-y-2">
            {data.blockers.map(b => (
              <div key={b.competencyId} className="flex items-center justify-between">
                <span className="text-sm font-medium">{b.competencyTitle}</span>
                <span className="text-xs text-amber-600 font-semibold">{b.level}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strengths */}
      {data.strengths.length > 0 && (
        <div className="rounded-2xl p-4 border border-emerald-200/50 bg-gradient-to-r from-emerald-50 to-teal-50">
          <h4 className="text-xs font-semibold text-emerald-700 mb-2.5 flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5" />
            Ce que tu maîtrises
          </h4>
          <div className="space-y-2">
            {data.strengths.map(s => (
              <div key={s.competencyId} className="flex items-center justify-between">
                <span className="text-sm font-medium">{s.competencyTitle}</span>
                <span className="text-xs text-emerald-600 font-semibold">{s.level}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {data.recommendations.length > 0 && (
        <div className="rounded-2xl p-4 border border-purple-200/50 bg-gradient-to-r from-purple-50 to-violet-50">
          <h4 className="text-xs font-semibold text-purple-700 mb-2.5 flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" />
            Ce qui te ferait le plus progresser
          </h4>
          <div className="space-y-2">
            {data.recommendations.map(r => (
              <div key={r.competencyId}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{r.competencyTitle}</span>
                  <span className="text-xs text-purple-600 font-semibold">{r.level}%</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{r.action}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
