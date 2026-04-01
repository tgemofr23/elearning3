import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { Course, CourseMetadata } from '@/types/database'

/**
 * GET /api/courses
 * Returns all available courses (macro competencies)
 */
export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('competencies')
    .select('id, title, description, metadata')
    .eq('level_in_tree', 'macro')
    .order('order_index')

  if (error) {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }

  const courses: Course[] = (data || []).map((c: { id: string; title: string; description: string; metadata: CourseMetadata | null }) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    metadata: (c.metadata || {}) as CourseMetadata,
  }))

  return NextResponse.json({ courses })
}
