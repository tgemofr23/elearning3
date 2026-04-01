import OpenAI from 'openai'
import type { AIProvider, ChatMessage, ChatOptions, EvaluationResult } from './provider'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export class OpenAIProvider implements AIProvider {
  async chat(messages: ChatMessage[], options?: ChatOptions): Promise<string> {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 1024,
    })

    return response.choices[0].message.content ?? ''
  }

  async *chatStream(messages: ChatMessage[], options?: ChatOptions): AsyncIterable<string> {
    const stream = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 1024,
      stream: true,
    })

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content
      if (content) {
        yield content
      }
    }
  }

  async evaluate(prompt: string, response: string, rubric: string): Promise<EvaluationResult> {
    const evaluationPrompt = `Tu es un evaluateur pedagogique expert. Evalue la reponse de l'apprenant.

CONSIGNE DONNEE A L'APPRENANT:
${prompt}

REPONSE DE L'APPRENANT:
${response}

GRILLE D'EVALUATION:
${rubric}

Reponds en JSON avec ce format exact:
{
  "score": <number 0-100>,
  "feedback": "<feedback specifique et actionnable en francais, 2-3 phrases max>",
  "errorType": "<comprehension|application|oubli|misconception ou null si correct>",
  "suggestions": ["<suggestion concrete 1>", "<suggestion concrete 2>"]
}`

    try {
      // response_format json_object force GPT-4o a retourner du JSON pur sans backticks markdown
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: 'Tu reponds uniquement en JSON valide, sans markdown.' },
          { role: 'user', content: evaluationPrompt },
        ],
        temperature: 0.3,
        max_tokens: 600,
        response_format: { type: 'json_object' },
      })

      const raw = completion.choices[0]?.message?.content ?? '{}'
      return JSON.parse(raw) as EvaluationResult
    } catch (err) {
      console.error('[OpenAI evaluate] Error:', err)
      return {
        score: 50,
        feedback: 'Évaluation temporairement indisponible. Ta réponse a bien été enregistrée.',
        errorType: null,
        suggestions: [],
      }
    }
  }

  async transcribeAudio(audioBlob: Blob): Promise<string> {
    const file = new File([audioBlob], 'audio.webm', { type: 'audio/webm' })

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: 'whisper-1',
      language: 'fr',
    })

    return transcription.text
  }

  async textToSpeech(text: string): Promise<ArrayBuffer> {
    const response = await openai.audio.speech.create({
      model: 'tts-1',
      voice: 'nova',
      input: text,
      response_format: 'mp3',
    })

    return response.arrayBuffer()
  }
}
