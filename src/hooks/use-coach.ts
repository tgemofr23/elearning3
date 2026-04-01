'use client'

import { useState, useCallback, useRef } from 'react'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isStreaming?: boolean
}

interface UseCoachOptions {
  protocol?: string
  competencyId?: string
  competencyTitle?: string
  conversationId?: string
}

export function useCoach(options: UseCoachOptions = {}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return

    setError(null)

    // Ajouter le message utilisateur
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
    }

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    }

    setMessages(prev => [...prev, userMessage, assistantMessage])
    setIsLoading(true)

    // Construire l'historique pour l'API
    const chatMessages = [
      ...messages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
      { role: 'user' as const, content },
    ]

    try {
      abortRef.current = new AbortController()

      const response = await fetch('/api/coach/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatMessages,
          protocol: options.protocol || 'socratic_tutor',
          competencyId: options.competencyId,
          competencyTitle: options.competencyTitle,
          conversationId: options.conversationId,
          stream: true,
        }),
        signal: abortRef.current.signal,
      })

      if (!response.ok) {
        throw new Error('Erreur du coach IA')
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error('Stream non disponible')

      const decoder = new TextDecoder()
      let fullContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const text = decoder.decode(value, { stream: true })
        const lines = text.split('\n').filter(l => l.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))

            if (data.error) {
              setError(data.error)
              break
            }

            if (data.content) {
              fullContent += data.content
              setMessages(prev =>
                prev.map(m =>
                  m.id === assistantMessage.id
                    ? { ...m, content: fullContent, isStreaming: true }
                    : m
                )
              )
            }

            if (data.done) {
              setMessages(prev =>
                prev.map(m =>
                  m.id === assistantMessage.id
                    ? { ...m, content: fullContent, isStreaming: false }
                    : m
                )
              )
            }
          } catch {
            // Ligne SSE malformée, ignorer
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return

      setError('Impossible de contacter le coach IA')
      setMessages(prev => prev.filter(m => m.id !== assistantMessage.id))
    } finally {
      setIsLoading(false)
      abortRef.current = null
    }
  }, [messages, isLoading, options])

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort()
    setIsLoading(false)
    setMessages(prev =>
      prev.map(m => m.isStreaming ? { ...m, isStreaming: false } : m)
    )
  }, [])

  const clearMessages = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    stopGeneration,
    clearMessages,
  }
}
