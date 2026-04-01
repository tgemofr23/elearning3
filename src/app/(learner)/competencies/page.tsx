'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Map, ChevronRight, Zap, BookOpen, Trophy, Clock, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/shared/mascot'
import { cn } from '@/lib/utils'
import { useCourse } from '@/hooks/use-course'

interface CompetencyData {
  id: string
  parentId: string | null
  title: string
  description: string
  levelInTree: string
  tags: string[]
  mastery: number
  dueCards: number
  totalAtoms: number
  completedAtoms: number
  status: 'mastered' | 'in_progress' | 'started' | 'not_started'
}

const statusConfig = {
  mastered: {
    label: 'Maîtrisée',
    color: '#69e094',
    bgGradient: 'linear-gradient(135deg, #e0f9ea 0%, #c5f0d5 100%)',
    icon: Trophy,
    textColor: 'text-brand-green',
  },
  in_progress: {
    label: 'En cours',
    color: '#ff7b03',
    bgGradient: 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)',
    icon: Zap,
    textColor: 'text-brand-orange',
  },
  started: {
    label: 'Commencée',
    color: '#7ab8f2',
    bgGradient: 'linear-gradient(135deg, #e3f0ff 0%, #c7dff7 100%)',
    icon: BookOpen,
    textColor: 'text-brand-blue',
  },
  not_started: {
    label: 'À découvrir',
    color: '#d1d5db',
    bgGradient: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
    icon: Lock,
    textColor: 'text-muted-foreground',
  },
}

export default function CompetenciesPage() {
  const router = useRouter()
  const { activeCourseId } = useCourse()
  const [competencies, setCompetencies] = useState<CompetencyData[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    const fetchCompetencies = async () => {
      try {
        const courseParam = activeCourseId ? `?courseId=${activeCourseId}` : ''
        const res = await fetch(`/api/learner/competencies${courseParam}`)
        if (!res.ok) throw new Error('Failed to fetch')
        const data = await res.json()
        setCompetencies(data.competencies || [])
      } catch {
        // Silently fail
      } finally {
        setLoading(false)
      }
    }
    fetchCompetencies()
  }, [activeCourseId])

  // Organiser en arbre : racines (pas de parent) et enfants
  const roots = competencies.filter(c => !c.parentId)
  const children = (parentId: string) => competencies.filter(c => c.parentId === parentId)

  // Calculer la maîtrise globale
  const overallMastery = competencies.length > 0
    ? Math.round(competencies.reduce((sum, c) => sum + c.mastery, 0) / competencies.length)
    : 0

  const totalDue = competencies.reduce((sum, c) => sum + c.dueCards, 0)

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Mascot mood="thinking" size="lg" animate />
        <p className="text-muted-foreground text-sm">Chargement de tes compétences...</p>
      </div>
    )
  }

  return (
    <div className="px-4 py-6 pb-24 max-w-lg mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Map className="h-5 w-5 text-brand-purple" />
          <h1 className="text-xl font-bold">Carte de compétences</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Visualise ta progression et tes forces
        </p>
      </div>

      {/* Global stats */}
      <div className="rounded-2xl p-4 mb-6 border" style={{ background: 'linear-gradient(135deg, #f0e6ff 0%, #e8dcf8 100%)' }}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-brand-purple">Maîtrise globale</span>
          <span className="text-2xl font-bold text-brand-purple">{overallMastery}%</span>
        </div>
        <div className="h-3 bg-white/50 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${overallMastery}%`,
              background: 'linear-gradient(90deg, #b177ed, #7ab8f2)',
            }}
          />
        </div>
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-brand-green" />
            {competencies.filter(c => c.status === 'mastered').length} maîtrisées
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-brand-orange" />
            {competencies.filter(c => c.status === 'in_progress').length} en cours
          </div>
          {totalDue > 0 && (
            <div className="flex items-center gap-1 text-xs text-brand-orange font-medium ml-auto">
              <Clock className="h-3 w-3" />
              {totalDue} révision{totalDue > 1 ? 's' : ''} due{totalDue > 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>

      {/* Competency tree */}
      <div className="space-y-3">
        {roots.map((root) => {
          const kids = children(root.id)
          const isExpanded = expandedId === root.id
          const hasKids = kids.length > 0
          const config = statusConfig[root.status]

          // Si c'est une macro-compétence avec enfants, afficher le groupe
          if (hasKids) {
            const groupMastery = Math.round(
              kids.reduce((s, k) => s + k.mastery, 0) / kids.length
            )

            return (
              <div key={root.id} className="space-y-2">
                {/* Macro card */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : root.id)}
                  className="w-full text-left rounded-2xl border p-4 transition-all active:scale-[0.98]"
                  style={{ background: config.bgGradient }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${config.color}30` }}
                    >
                      <config.icon className="h-5 w-5" style={{ color: config.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{root.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {kids.length} sous-compétence{kids.length > 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <CircleProgress value={groupMastery} color={config.color} size={40} />
                      <ChevronRight
                        className={cn(
                          'h-4 w-4 text-muted-foreground transition-transform',
                          isExpanded && 'rotate-90'
                        )}
                      />
                    </div>
                  </div>
                </button>

                {/* Children */}
                {isExpanded && (
                  <div className="ml-4 space-y-2 border-l-2 border-brand-purple/20 pl-3">
                    {kids.map((kid) => (
                      <CompetencyCard
                        key={kid.id}
                        competency={kid}
                        onPractice={() => router.push(`/session/practice?competency=${kid.id}${activeCourseId ? `&course=${activeCourseId}` : ''}`)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )
          }

          // Compétence simple sans enfants
          return (
            <CompetencyCard
              key={root.id}
              competency={root}
              onPractice={() => router.push(`/session/practice?competency=${root.id}${activeCourseId ? `&course=${activeCourseId}` : ''}`)}
            />
          )
        })}
      </div>

      {competencies.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 gap-4">
          <Mascot mood="encouraging" size="lg" />
          <p className="text-muted-foreground text-center text-sm">
            Aucune compétence disponible pour le moment.
          </p>
        </div>
      )}
    </div>
  )
}

// --- Competency Card ---
function CompetencyCard({
  competency,
  onPractice,
}: {
  competency: CompetencyData
  onPractice: () => void
}) {
  const config = statusConfig[competency.status]
  const Icon = config.icon

  return (
    <div
      className="rounded-2xl border p-4 transition-all"
      style={{ background: config.bgGradient }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ background: `${config.color}30` }}
        >
          <Icon className="h-4 w-4" style={{ color: config.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-sm truncate">{competency.title}</p>
            <CircleProgress value={competency.mastery} color={config.color} size={36} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
            {competency.description}
          </p>

          {/* Progress details */}
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[10px] text-muted-foreground">
              {competency.completedAtoms}/{competency.totalAtoms} atomes
            </span>
            {competency.dueCards > 0 && (
              <span className="text-[10px] text-brand-orange font-medium flex items-center gap-0.5">
                <Clock className="h-2.5 w-2.5" />
                {competency.dueCards} à réviser
              </span>
            )}
          </div>

          {/* Mastery bar */}
          <div className="h-1.5 bg-white/50 rounded-full overflow-hidden mt-2">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(competency.mastery, 2)}%`,
                backgroundColor: config.color,
              }}
            />
          </div>
        </div>
      </div>

      {/* Action */}
      {competency.totalAtoms > 0 && (
        <Button
          onClick={onPractice}
          size="sm"
          className="w-full mt-3 rounded-xl h-9 text-xs font-semibold"
          style={{
            backgroundColor: config.color,
            color: 'white',
          }}
        >
          {competency.status === 'not_started' ? 'Commencer' :
           competency.dueCards > 0 ? 'Réviser' : 'Pratiquer'}
        </Button>
      )}
    </div>
  )
}

// --- Circle Progress ---
function CircleProgress({
  value,
  color,
  size = 40,
}: {
  value: number
  color: string
  size?: number
}) {
  const radius = (size - 6) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (value / 100) * circumference

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth={3}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute text-[10px] font-bold" style={{ color }}>
        {value}
      </span>
    </div>
  )
}
