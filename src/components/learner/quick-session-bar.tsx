'use client'

import { useRouter } from 'next/navigation'
import { Zap, Clock, BookOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

interface QuickSessionBarProps {
  className?: string
  courseId?: string | null
}

const MODES = [
  {
    label: '3 min',
    mode: 'quick',
    icon: Zap,
    color: 'text-amber-600',
    bg: 'bg-amber-50 hover:bg-amber-100 border-amber-200',
  },
  {
    label: '7 min',
    mode: 'sprint',
    icon: Clock,
    color: 'text-orange-600',
    bg: 'bg-orange-50 hover:bg-orange-100 border-orange-200',
  },
  {
    label: '15 min',
    mode: 'practice',
    icon: BookOpen,
    color: 'text-purple-600',
    bg: 'bg-purple-50 hover:bg-purple-100 border-purple-200',
  },
] as const

export function QuickSessionBar({ className, courseId }: QuickSessionBarProps) {
  const router = useRouter()

  return (
    <div className={cn('flex gap-3', className)}>
      {MODES.map(({ label, mode, icon: Icon, color, bg }) => (
        <button
          key={mode}
          onClick={() => router.push(`/session/${mode}${courseId ? `?course=${courseId}` : ''}`)}
          className={cn(
            'flex-1 rounded-2xl border py-3 px-2 flex flex-col items-center gap-1.5 transition-all active:scale-95',
            bg
          )}
        >
          <Icon className={cn('h-5 w-5', color)} />
          <span className={cn('text-sm font-bold', color)}>{label}</span>
        </button>
      ))}
    </div>
  )
}
