/**
 * POST /api/simulation/chat
 * Conversational simulation — the AI plays a role (client, manager, patient...)
 * Uses the 'simulator' protocol from protocols.ts
 * Supports both streaming chat and debrief evaluation.
 */

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import OpenAI from 'openai'
import { PROTOCOLS, buildPersonaContext } from '@/lib/ai/protocols'
import { learnerModel } from '@/lib/learner'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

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
      systemPrompt,
      context,
      roleDescription,
      evaluationCriteria,
      exchangeCount = 0,
      maxTurns = 8,
      requestDebrief = false,
    } = body as {
      messages: Array<{ role: 'user' | 'assistant'; content: string }>
      systemPrompt: string
      context: string
      roleDescription: string
      evaluationCriteria?: string[]
      exchangeCount: number
      maxTurns: number
      requestDebrief: boolean
    }

    if (!messages || messages.length === 0) {
      return new Response('Messages requis', { status: 400 })
    }

    // Load learner persona for personalization
    const persona = await learnerModel.getPersona(user.id)
    const personaBlock = buildPersonaContext(persona)

    // === DEBRIEF MODE ===
    if (requestDebrief) {
      const debriefPrompt = `Tu es un évaluateur pédagogique. Analyse la conversation de simulation suivante.

CONTEXTE DE LA SIMULATION:
- Rôle joué par l'IA : ${roleDescription}
- Situation : ${context}
${evaluationCriteria ? `- Critères d'évaluation : ${evaluationCriteria.join(', ')}` : ''}
${personaBlock}

CONVERSATION:
${messages.map(m => `${m.role === 'user' ? 'APPRENANT' : 'PERSONNAGE'}: ${m.content}`).join('\n')}

Réponds en JSON strict avec cette structure :
{
  "score": <nombre de 0 à 100>,
  "summary": "<résumé en 2-3 phrases du déroulement>",
  "strengths": ["<point fort 1>", "<point fort 2>"],
  "improvements": ["<axe d'amélioration 1>", "<axe d'amélioration 2>"]
}

Sois bienveillant mais rigoureux. Évalue la qualité de la communication, l'adaptation au contexte, et l'atteinte des objectifs.`

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'system', content: debriefPrompt }],
        temperature: 0.3,
        max_tokens: 500,
        response_format: { type: 'json_object' },
      })

      const content = completion.choices[0]?.message?.content || '{}'
      try {
        const parsed = JSON.parse(content)
        return Response.json(parsed)
      } catch {
        return Response.json({
          score: 50,
          summary: 'Simulation terminée.',
          strengths: ['Participation active'],
          improvements: ['Essaie d\'être plus précis dans tes réponses'],
        })
      }
    }

    // === STREAMING CHAT MODE ===
    if (exchangeCount >= maxTurns) {
      return Response.json({
        content: "La simulation est terminée. Clique sur le bouton pour voir ton débrief.",
        limitReached: true,
      })
    }

    // Build the full system prompt using the simulator protocol + atom context
    const fullSystemPrompt = `${PROTOCOLS.simulator}

TON RÔLE DANS CETTE SIMULATION:
${systemPrompt || roleDescription}

SITUATION:
${context}

CONSIGNES SUPPLÉMENTAIRES:
- Reste dans ton rôle à 100%
- Tes réponses sont courtes et naturelles (2-4 phrases max)
- Réagis aux propos de l'apprenant de manière réaliste
- Si l'apprenant est hors sujet, ramène la conversation dans le contexte
${personaBlock}`

    const fullMessages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: fullSystemPrompt },
      ...messages,
    ]

    const encoder = new TextEncoder()
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          const stream = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: fullMessages,
            temperature: 0.8,
            max_tokens: 400,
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
          console.error('Simulation chat stream error:', err)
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
    console.error('Simulation chat error:', error)
    return new Response('Erreur serveur', { status: 500 })
  }
}
