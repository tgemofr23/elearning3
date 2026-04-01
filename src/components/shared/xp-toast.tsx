'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface XPToastProps {
  xp: number
  label: string
  onDone?: () => void
}

/**
 * Micro-récompense visuelle : petit toast animé qui apparaît
 * quand l'apprenant gagne de l'XP
 */
export function XPToast({ xp, label, onDone }: XPToastProps) {
  const [visible, setVisible] = useState(false)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    // Entrée
    requestAnimationFrame(() => setVisible(true))

    // Sortie après 2s
    const timer = setTimeout(() => {
      setExiting(true)
      setTimeout(() => onDone?.(), 400)
    }, 2000)

    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div
      className={cn(
        'fixed top-20 left-1/2 -translate-x-1/2 z-[100] pointer-events-none',
        'transition-all duration-400',
        visible && !exiting ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4',
      )}
    >
      <div
        className="flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg border"
        style={{
          background: 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)',
          borderColor: '#ff7b0340',
        }}
      >
        <span className="text-lg">⚡</span>
        <span className="text-sm font-bold text-brand-orange">+{xp} XP</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  )
}

/**
 * Composant qui gère une file de toasts XP
 */
export function XPToastQueue({ events }: { events: Array<{ xp: number; label: string }> }) {
  const [queue, setQueue] = useState<Array<{ xp: number; label: string; id: number }>>([])
  const [nextId, setNextId] = useState(0)

  useEffect(() => {
    if (events.length === 0) return
    // Ajouter tous les events à la queue
    const newItems = events.map((e, i) => ({ ...e, id: nextId + i }))
    setQueue(prev => [...prev, ...newItems])
    setNextId(prev => prev + events.length)
  }, [events]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleDone = (id: number) => {
    setQueue(prev => prev.filter(q => q.id !== id))
  }

  // N'afficher que le premier toast
  const current = queue[0]
  if (!current) return null

  return (
    <XPToast
      key={current.id}
      xp={current.xp}
      label={current.label}
      onDone={() => handleDone(current.id)}
    />
  )
}
