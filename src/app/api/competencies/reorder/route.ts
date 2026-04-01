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

export async function PATCH(request: Request) {
  const auth = await requireAdmin()
  if ('error' in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  const { id, direction } = await request.json() as { id: string; direction: 'up' | 'down' }

  // Get current competency
  const { data: current } = await auth.supabase
    .from('competencies')
    .select('*')
    .eq('id', id)
    .single()

  if (!current) {
    return NextResponse.json({ error: 'Compétence non trouvée' }, { status: 404 })
  }

  // Find sibling to swap with
  const operator = direction === 'up' ? 'lt' : 'gt'
  const order = direction === 'up' ? 'desc' : 'asc'

  let query = auth.supabase
    .from('competencies')
    .select('*')

  if (current.parent_id) {
    query = query.eq('parent_id', current.parent_id)
  } else {
    query = query.is('parent_id', null)
  }

  const { data: sibling } = await query
    .filter('order_index', operator, current.order_index)
    .order('order_index', { ascending: order === 'asc' })
    .limit(1)
    .single()

  if (!sibling) {
    return NextResponse.json({ error: 'Impossible de déplacer' }, { status: 400 })
  }

  // Swap order_index
  await auth.supabase
    .from('competencies')
    .update({ order_index: sibling.order_index })
    .eq('id', current.id)

  await auth.supabase
    .from('competencies')
    .update({ order_index: current.order_index })
    .eq('id', sibling.id)

  return NextResponse.json({ success: true })
}
