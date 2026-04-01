'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import type { Course } from '@/types/database'

interface CourseContextValue {
  courses: Course[]
  activeCourseId: string | null
  activeCourse: Course | null
  switchCourse: (courseId: string) => void
  loading: boolean
}

const CourseContext = createContext<CourseContextValue>({
  courses: [],
  activeCourseId: null,
  activeCourse: null,
  switchCourse: () => {},
  loading: true,
})

const STORAGE_KEY = 'active_course_id'

export function CourseProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<Course[]>([])
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Fetch courses on mount
  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch('/api/courses')
        if (!res.ok) return
        const { courses: fetchedCourses } = await res.json()
        setCourses(fetchedCourses || [])

        // Determine active course
        const stored = localStorage.getItem(STORAGE_KEY)
        const validStored = stored && fetchedCourses.some((c: Course) => c.id === stored)

        if (validStored) {
          setActiveCourseId(stored)
        } else if (fetchedCourses.length > 0) {
          const firstId = fetchedCourses[0].id
          setActiveCourseId(firstId)
          localStorage.setItem(STORAGE_KEY, firstId)
        }
      } catch {
        // Silently fail
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  const switchCourse = useCallback((courseId: string) => {
    setActiveCourseId(courseId)
    localStorage.setItem(STORAGE_KEY, courseId)

    // Persist to server (fire-and-forget)
    fetch('/api/learner/preferences', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active_course_id: courseId }),
    }).catch(() => {})
  }, [])

  const activeCourse = courses.find(c => c.id === activeCourseId) || null

  return (
    <CourseContext.Provider value={{ courses, activeCourseId, activeCourse, switchCourse, loading }}>
      {children}
    </CourseContext.Provider>
  )
}

export function useCourse() {
  return useContext(CourseContext)
}
