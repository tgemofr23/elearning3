/**
 * Coach IA - API de conversation avec streaming
 *
 * Gère les conversations pédagogiques avec protocoles contraints
 */

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAIProvider, type ChatMessage } from '@/lib/ai/provider'
import { buildContextualPrompt, type ProtocolType } from '@/lib/ai/protocols'
import { learnerModel } from '@/lib/learner'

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
      protocol = 'socratic_tutor',
      competencyId,
      competencyTitle,
      conversationId,
      stream = true,
    } = body as {
      messages: ChatMessage[]
      protocol: ProtocolType
      competencyId?: string
      competencyTitle?: string
      conversationId?: string
      stream?: boolean
    }

    if (!messages || messages.length === 0) {
      return new Response('Messages requis', { status: 400 })
    }

    // Construire le contexte apprenant + persona
    const profile = await learnerModel.getProfile(user.id)
    const persona = profile?.learner_persona || {}
    const learnerLevel = competencyId
      ? (profile?.current_competency_levels as Record<string, number>)?.[competencyId] || 0
      : 0
    const errorHistory = competencyId
      ? (profile?.error_patterns as Record<string, string[]>)?.[competencyId] || []
      : []

    // Construire le system prompt avec protocole + contexte + persona
    const systemPrompt = buildContextualPrompt(
      protocol,
      competencyTitle || 'Général',
      learnerLevel,
      errorHistory,
      undefined,
      persona
    )

    // Assembler les messages avec le system prompt
    const fullMessages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...messages,
    ]

    const ai = await getAIProvider()

    // Sauvegarder la conversation
    if (conversationId) {
      await supabase
        .from('ai_conversations')
        .update({
          messages: fullMessages,
          updated_at: new Date().toISOString(),
        })
        .eq('id', conversationId)
    }

    if (stream) {
      // Streaming response
      const encoder = new TextEncoder()
      const readableStream = new ReadableStream({
        async start(controller) {
          try {
            let fullResponse = ''
            const streamIterator = ai.chatStream(fullMessages, {
              temperature: 0.7,
              maxTokens: 1024,
            })

            for await (const chunk of streamIterator) {
              fullResponse += chunk
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`)
              )
            }

            // Envoyer le signal de fin
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ done: true, fullResponse })}\n\n`)
            )

            // Sauvegarder le message assistant
            if (conversationId) {
              const updatedMessages = [
                ...fullMessages,
                { role: 'assistant' as const, content: fullResponse },
              ]
              await supabase
                .from('ai_conversations')
                .update({
                  messages: updatedMessages,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', conversationId)
            }

            controller.close()
          } catch (err) {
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
          'Connection': 'keep-alive',
        },
      })
    }

    // Non-streaming response
    const response = await ai.chat(fullMessages, {
      temperature: 0.7,
      maxTokens: 1024,
    })

    return Response.json({ content: response })
  } catch (error) {
    console.error('Coach chat error:', error)
    return new Response('Erreur du coach IA', { status: 500 })
  }
}
