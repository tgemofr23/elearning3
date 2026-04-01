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

export async function GET() {
  const auth = await requireAdmin()
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const { data, error } = await auth.supabase
    .from('competencies')
    .select('*')
    .order('order_index', { ascending: true })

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

  // Get max order_index for siblings
  const { data: siblings } = await auth.supabase
    .from('competencies')
    .select('order_index')
    .eq('parent_id', body.parent_id ?? null)
    .order('order_index', { ascending: false })
    .limit(1)

  const nextOrder = siblings && siblings.length > 0 ? siblings[0].order_index + 1 : 0

  const { data, error } = await auth.supabase
    .from('competencies')
    .insert({
      title: body.title,
      description: body.description || '',
      parent_id: body.parent_id || null,
      level_in_tree: body.level_in_tree || 'leaf',
      prerequisite_ids: body.prerequisite_ids || [],
      difficulty_range: body.difficulty_range || [1, 5],
      tags: body.tags || [],
      order_index: nextOrder,
      created_by: auth.user.id,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
