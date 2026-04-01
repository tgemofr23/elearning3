/**
 * Audio API - Text-to-Speech (OpenAI TTS)
 */

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAIProvider } from '@/lib/ai/provider'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return new Response('Non authentifié', { status: 401 })
    }

    const body = await request.json()
    const { text } = body

    if (!text) {
      return new Response('Texte requis', { status: 400 })
    }

    // Limiter la longueur du texte (coût API)
    if (text.length > 2000) {
      return new Response('Texte trop long (max 2000 caractères)', { status: 400 })
    }

    const ai = await getAIProvider()
    const audioBuffer = await ai.textToSpeech(text)

    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
      },
    })
  } catch (error) {
    console.error('TTS error:', error)
    return new Response('Erreur lors de la synthèse vocale', { status: 500 })
  }
}
