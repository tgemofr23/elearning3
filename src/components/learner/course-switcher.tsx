'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { useCourse } from '@/hooks/use-course'

export function CourseSwitcher() {
  const { courses, activeCourse, switchCourse, loading } = useCourse()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  if (loading || courses.length <= 1) return null

  const emoji = activeCourse?.metadata?.course_emoji || '📚'
  const title = activeCourse?.metadata?.short_title || activeCourse?.title || 'Formation'
  const color = activeCourse?.metadata?.course_color || '#ff7b03'

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-center gap-2 py-2 px-4 text-sm font-semibold transition-colors border-b"
        style={{ backgroundColor: `${color}08`, borderBottomColor: `${color}20` }}
      >
        <span className="text-base">{emoji}</span>
        <span style={{ color }}>{title}</span>
        <ChevronDown
          className="h-3.5 w-3.5 transition-transform"
          style={{ color, transform: open ? 'rotate(180deg)' : 'rotate(0)' }}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-0 z-50 bg-card border-b shadow-lg animate-slide-up">
          {courses.map((course) => {
            const isActive = course.id === activeCourse?.id
            const cEmoji = course.metadata?.course_emoji || '📚'
            const cTitle = course.metadata?.short_title || course.title
            const cColor = course.metadata?.course_color || '#666'

            return (
              <button
                key={course.id}
                onClick={() => {
                  switchCourse(course.id)
                  setOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                  isActive ? 'bg-muted/50' : 'hover:bg-muted/30'
                }`}
              >
                <span className="text-lg">{cEmoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: isActive ? cColor : undefined }}>
                    {cTitle}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {course.description}
                  </p>
                </div>
                {isActive && (
                  <Check className="h-4 w-4 flex-shrink-0" style={{ color: cColor }} />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
