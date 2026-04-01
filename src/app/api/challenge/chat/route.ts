/**
 * POST /api/challenge/chat
 * Sandbox chat for real_world_challenge atoms.
 * The user practices prompting inside a constrained ChatGPT-like sandbox.
 * Uses gpt-4o-mini to keep costs low.
 */

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const MAX_EXCHANGES = 8 // max user messages per challenge

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return new Response('Non authentifié', { status: 401 })
    }

    const body = await request.json()
    const {
      messages,
      sandboxSystemPrompt,
      exchangeCount = 0,
    } = body as {
      messages: Array<{ role: 'user' | 'assistant'; content: string }>
      sandboxSystemPrompt: string
      exchangeCount: number
    }

    if (!messages || messages.length === 0) {
      return new Response('Messages requis', { status: 400 })
    }

    if (exchangeCount >= MAX_EXCHANGES) {
      return Response.json({
        content: "Tu as atteint la limite d'échanges pour ce défi. Clique sur \"Soumettre mon travail\" pour obtenir ton évaluation.",
        limitReached: true,
      })
    }

    // Build the full messages array with the sandbox system prompt
    const systemPrompt = `${sandboxSystemPrompt}

RÈGLES IMPORTANTES:
- Tu es un assistant IA généraliste (type ChatGPT) qui répond aux demandes de l'utilisateur.
- Réponds de manière naturelle et utile, comme le ferait ChatGPT.
- Ne mentionne JAMAIS que tu es dans un exercice ou un sandbox.
- Ne donne JAMAIS de conseil sur comment améliorer le prompt de l'utilisateur.
- Comporte-toi exactement comme ChatGPT le ferait face à ce prompt.
- Réponds en français sauf si l'utilisateur écrit dans une autre langue.
- Garde tes réponses concises (max 300 mots).`

    const fullMessages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...messages,
    ]

    // Use gpt-4o-mini for cost efficiency in the sandbox
    const encoder = new TextEncoder()
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          const stream = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: fullMessages,
            temperature: 0.7,
            max_tokens: 800,
            stream: true,
          })

          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content
            if (content) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
              )
            }
          }

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
          )
          controller.close()
        } catch (err) {
          console.error('Challenge chat stream error:', err)
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: 'Erreur lors de la génération' })}\n\n`)
          )
          controller.close()
        }
      },
    })

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Challenge chat error:', error)
    return new Response('Erreur serveur', { status: 500 })
  }
}
