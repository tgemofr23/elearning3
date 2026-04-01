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

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin()
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const { id } = await params
  const body = await request.json()

  const { data, error } = await auth.supabase
    .from('competencies')
    .update({
      title: body.title,
      description: body.description,
      parent_id: body.parent_id || null,
      level_in_tree: body.level_in_tree,
      prerequisite_ids: body.prerequisite_ids || [],
      difficulty_range: body.difficulty_range || [1, 5],
      tags: body.tags || [],
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin()
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const { id } = await params

  // Check for children
  const { data: children } = await auth.supabase
    .from('competencies')
    .select('id')
    .eq('parent_id', id)

  if (children && children.length > 0) {
    return NextResponse.json(
      { error: 'Impossible de supprimer une compétence qui a des sous-compétences. Supprimez d\'abord les enfants.' },
      { status: 400 }
    )
  }

  const { error } = await auth.supabase
    .from('competencies')
    .delete()
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
