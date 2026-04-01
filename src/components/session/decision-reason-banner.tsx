'use client'

import { useState } from 'react'
import { Clock, AlertTriangle, Sparkles, TrendingUp, Trophy, Brain, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { DecisionAction } from '@/lib/engine/rules'

interface DecisionReasonBannerProps {
  action: DecisionAction | string
  reason?: string
  className?: string
}

const REASON_CONFIG: Record<string, {
  icon: React.ElementType
  label: string
  detail: string
  gradient: string
  textColor: string
  iconColor: string
}> = {
  review_due: {
    icon: Clock,
    label: 'Révision',
    detail: 'On vérifie que c\'est bien ancré dans ta mémoire.',
    gradient: 'from-blue-50 to-sky-50 border-blue-200/50',
    textColor: 'text-blue-700',
    iconColor: 'text-blue-500',
  },
  remediate: {
    icon: AlertTriangle,
    label: 'Remédiation',
    detail: 'Tu as eu du mal avec ce sujet — retravaillons-le ensemble.',
    gradient: 'from-amber-50 to-orange-50 border-amber-200/50',
    textColor: 'text-amber-700',
    iconColor: 'text-amber-500',
  },
  introduce_new: {
    icon: Sparkles,
    label: 'Découverte',
    detail: 'Un nouveau concept à explorer !',
    gradient: 'from-violet-50 to-purple-50 border-violet-200/50',
    textColor: 'text-violet-700',
    iconColor: 'text-violet-500',
  },
  deepen: {
    icon: TrendingUp,
    label: 'Approfondissement',
    detail: 'Tu progresses bien — on monte d\'un cran.',
    gradient: 'from-emerald-50 to-teal-50 border-emerald-200/50',
    textColor: 'text-emerald-700',
    iconColor: 'text-emerald-500',
  },
  challenge: {
    icon: Trophy,
    label: 'Défi',
    detail: 'Tu maîtrises bien ce sujet — voici un challenge.',
    gradient: 'from-rose-50 to-pink-50 border-rose-200/50',
    textColor: 'text-rose-700',
    iconColor: 'text-rose-500',
  },
  recall: {
    icon: Brain,
    label: 'Rappel actif',
    detail: 'On réactive ta mémoire sur ce que tu as appris.',
    gradient: 'from-purple-50 to-fuchsia-50 border-purple-200/50',
    textColor: 'text-purple-700',
    iconColor: 'text-purple-500',
  },
}

export function DecisionReasonBanner({ action, reason, className }: DecisionReasonBannerProps) {
  const [expanded, setExpanded] = useState(false)
  const config = REASON_CONFIG[action]

  if (!config) return null

  const Icon = config.icon

  return (
    <button
      onClick={() => setExpanded(!expanded)}
      className={cn(
        'w-full rounded-xl border px-4 py-2.5 bg-gradient-to-r transition-all duration-200 text-left',
        config.gradient,
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        <Icon className={cn('h-4 w-4 flex-shrink-0', config.iconColor)} />
        <span className={cn('text-sm font-semibold flex-1', config.textColor)}>
          {config.label}
        </span>
        {expanded
          ? <ChevronUp className={cn('h-3.5 w-3.5', config.iconColor)} />
          : <ChevronDown className={cn('h-3.5 w-3.5', config.iconColor)} />
        }
      </div>

      {expanded && (
        <p className={cn('text-xs mt-1.5 leading-relaxed opacity-80', config.textColor)}>
          {config.detail}
        </p>
      )}
    </button>
  )
}
