'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clock, Target, Zap, Play, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SessionLauncherProps {
  competencies?: Array<{ id: string; title: string }>
  onClose: () => void
}

const DURATION_OPTIONS = [
  { label: '3 min', value: 'quick', seconds: 180, icon: Zap, color: 'text-amber-500', bg: 'bg-amber-50 border-amber-200', desc: 'Micro-session rapide' },
  { label: '7 min', value: 'sprint', seconds: 420, icon: Clock, color: 'text-orange-500', bg: 'bg-orange-50 border-orange-200', desc: 'Sprint concentré' },
  { label: '15 min', value: 'practice', seconds: 900, icon: Target, color: 'text-purple-500', bg: 'bg-purple-50 border-purple-200', desc: 'Session complète' },
] as const

export function SessionLauncher({ competencies, onClose }: SessionLauncherProps) {
  const router = useRouter()
  const [selectedMode, setSelectedMode] = useState<string>('sprint')
  const [selectedCompetency, setSelectedCompetency] = useState<string | null>(null)

  const handleLaunch = () => {
    const params = new URLSearchParams()
    if (selectedCompetency) {
      params.set('competency', selectedCompetency)
    }
    const query = params.toString() ? `?${params.toString()}` : ''
    router.push(`/session/${selectedMode}${query}`)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <div className="relative w-full max-w-md bg-background rounded-t-3xl sm:rounded-3xl p-6 pb-8 animate-slide-up shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold">Lancer une session</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-muted">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* Duration picker */}
        <p className="text-sm font-medium text-muted-foreground mb-3">Combien de temps as-tu ?</p>
        <div className="grid grid-cols-3 gap-3 mb-5">
          {DURATION_OPTIONS.map((opt) => {
            const Icon = opt.icon
            const isSelected = selectedMode === opt.value
            return (
              <button
                key={opt.value}
                onClick={() => setSelectedMode(opt.value)}
                className={cn(
                  'rounded-2xl border-2 p-3 text-center transition-all',
                  isSelected
                    ? 'border-brand-orange bg-brand-orange-soft scale-[1.02]'
                    : 'border-border hover:border-brand-orange/40'
                )}
              >
                <Icon className={cn('h-5 w-5 mx-auto mb-1.5', isSelected ? 'text-brand-orange' : opt.color)} />
                <p className={cn('text-base font-bold', isSelected ? 'text-brand-orange' : '')}>{opt.label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{opt.desc}</p>
              </button>
            )
          })}
        </div>

        {/* Optional competency focus */}
        {competencies && competencies.length > 0 && (
          <>
            <p className="text-sm font-medium text-muted-foreground mb-3">
              Sur quoi veux-tu travailler ? <span className="text-xs opacity-60">(optionnel)</span>
            </p>
            <div className="flex flex-wrap gap-2 mb-5 max-h-24 overflow-y-auto">
              {competencies.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCompetency(
                    selectedCompetency === c.id ? null : c.id
                  )}
                  className={cn(
                    'text-xs rounded-full px-3 py-1.5 border transition-all',
                    selectedCompetency === c.id
                      ? 'border-brand-purple bg-brand-purple-soft text-brand-purple font-semibold'
                      : 'border-border hover:border-brand-purple/40'
                  )}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Launch button */}
        <Button
          onClick={handleLaunch}
          className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90"
        >
          <Play className="h-4 w-4 mr-2" />
          C'est parti !
        </Button>
      </div>
    </div>
  )
}
