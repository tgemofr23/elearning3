/**
 * Coach IA - Gestion des conversations (CRUD)
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Créer une nouvelle conversation
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const body = await request.json()
    const { protocol = 'socratic_tutor', competencyId, atomId } = body

    const { data, error } = await supabase
      .from('ai_conversations')
      .insert({
        user_id: user.id,
        protocol,
        competency_id: competencyId || null,
        atom_id: atomId || null,
        messages: [],
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error('Create conversation error:', error)
    return NextResponse.json({ error: 'Erreur' }, { status: 500 })
  }
}

// Récupérer les conversations de l'utilisateur
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20', 10)

    const { data, error } = await supabase
      .from('ai_conversations')
      .select('id, protocol, competency_id, atom_id, created_at, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(limit)

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error('Get conversations error:', error)
    return NextResponse.json({ error: 'Erreur' }, { status: 500 })
  }
}
