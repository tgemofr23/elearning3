import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { decisionEngine } from '@/lib/engine'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const { sessionId, atomId } = await request.json()

    if (!sessionId || !atomId) {
      return NextResponse.json({ error: 'sessionId et atomId requis' }, { status: 400 })
    }

    // Log the skip event
    await supabase.from('learning_events').insert({
      user_id: user.id,
      event_type: 'atom_skipped',
      payload: { atom_id: atomId, session_id: sessionId },
      session_id: sessionId,
    })

    // Get session mode
    const { data: session } = await supabase
      .from('learning_sessions')
      .select('mode')
      .eq('id', sessionId)
      .single()

    const mode = (session as { mode: string } | null)?.mode || 'practice'

    // Get next atom (skip doesn't count as completed)
    const nextDecision = await decisionEngine.getNextAtom(
      user.id,
      sessionId,
      mode as 'sprint' | 'practice' | 'quick'
    )

    let nextAtom = null
    if (nextDecision?.atomId) {
      const { data } = await supabase
        .from('learning_atoms')
        .select('*')
        .eq('id', nextDecision.atomId)
        .single()
      nextAtom = data
    }

    return NextResponse.json({
      skipped: true,
      decision: nextDecision,
      nextAtom,
    })
  } catch (error) {
    console.error('Skip error:', error)
    return NextResponse.json(
      { error: 'Erreur lors du skip' },
      { status: 500 }
    )
  }
}
