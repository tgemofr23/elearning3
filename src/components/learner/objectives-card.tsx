'use client'

import { useState } from 'react'
import { Target, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Objective {
  id: string
  label: string
  targetLevel: number
  currentLevel: number
}

interface ObjectivesCardProps {
  competencies?: Array<{ id: string; title: string; level: number }>
  className?: string
}

export function ObjectivesCard({ competencies = [], className }: ObjectivesCardProps) {
  const [objectives, setObjectives] = useState<Objective[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [selectedComp, setSelectedComp] = useState<string>('')

  const addObjective = () => {
    if (!selectedComp) return
    const comp = competencies.find(c => c.id === selectedComp)
    if (!comp) return

    setObjectives(prev => [...prev, {
      id: comp.id,
      label: comp.title,
      targetLevel: 80,
      currentLevel: comp.level,
    }])
    setSelectedComp('')
    setShowAdd(false)
  }

  const removeObjective = (id: string) => {
    setObjectives(prev => prev.filter(o => o.id !== id))
  }

  return (
    <div className={cn('rounded-2xl p-4 border bg-card', className)}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Target className="h-4 w-4 text-brand-orange" />
          Mes objectifs
        </h3>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="text-xs text-brand-orange font-medium flex items-center gap-1"
        >
          <Plus className="h-3.5 w-3.5" /> Ajouter
        </button>
      </div>

      {showAdd && (
        <div className="mb-3 flex gap-2">
          <select
            value={selectedComp}
            onChange={(e) => setSelectedComp(e.target.value)}
            className="flex-1 text-xs rounded-lg border bg-muted/50 px-2 py-1.5"
          >
            <option value="">Choisir une compétence...</option>
            {competencies
              .filter(c => !objectives.some(o => o.id === c.id))
              .map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
          </select>
          <Button
            onClick={addObjective}
            disabled={!selectedComp}
            className="text-xs rounded-lg h-8 px-3 bg-brand-orange hover:bg-brand-orange/90"
          >
            OK
          </Button>
        </div>
      )}

      {objectives.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">
          Définis tes objectifs d'apprentissage pour suivre ta progression
        </p>
      ) : (
        <div className="space-y-3">
          {objectives.map(obj => {
            const progress = Math.min((obj.currentLevel / obj.targetLevel) * 100, 100)
            return (
              <div key={obj.id} className="group">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium">{obj.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">
                      {obj.currentLevel}/{obj.targetLevel}%
                    </span>
                    <button
                      onClick={() => removeObjective(obj.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-brand-pink" />
                    </button>
                  </div>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${progress}%`,
                      background: progress >= 100
                        ? 'linear-gradient(90deg, #69e094, #4dd67e)'
                        : 'linear-gradient(90deg, #ff7b03, #ffc940)',
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
