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

    const body = await request.json()
    const { sessionId } = body

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId manquant' }, { status: 400 })
    }

    await decisionEngine.endSession(sessionId, user.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Session end error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la fin de session' },
      { status: 500 }
    )
  }
}
