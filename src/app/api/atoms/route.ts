import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié', status: 401 }

  const { data: role } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (role?.role !== 'admin') return { error: 'Accès refusé', status: 403 }
  return { supabase, user }
}

export async function GET(request: Request) {
  const auth = await requireAdmin()
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const { searchParams } = new URL(request.url)
  const competencyId = searchParams.get('competency_id')
  const status = searchParams.get('status')
  const type = searchParams.get('type')

  let query = auth.supabase
    .from('learning_atoms')
    .select('*, competencies(title)')
    .order('created_at', { ascending: false })

  if (competencyId) query = query.eq('competency_id', competencyId)
  if (status) query = query.eq('status', status)
  if (type) query = query.eq('type', type)

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const auth = await requireAdmin()
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const body = await request.json()

  const { data, error } = await auth.supabase
    .from('learning_atoms')
    .insert({
      competency_id: body.competency_id,
      type: body.type,
      content: body.content,
      difficulty: body.difficulty || 5,
      duration_seconds: body.duration_seconds || 120,
      format: body.format || 'text',
      context_tags: body.context_tags || [],
      cognitive_load: body.cognitive_load || 'medium',
      prerequisites: body.prerequisites || [],
      created_by: auth.user.id,
      status: body.status || 'draft',
    })
    .select('*, competencies(title)')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
