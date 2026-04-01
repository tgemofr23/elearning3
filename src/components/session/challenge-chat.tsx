'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Bot, User, Loader2, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ChallengeChatProps {
  /** System prompt that sets the sandbox context for this challenge */
  sandboxSystemPrompt: string
  /** Max user messages allowed */
  maxExchanges?: number
  /** Called when user submits the conversation for evaluation */
  onSubmit: (conversation: ChatMessage[]) => void
  /** Whether the parent is evaluating */
  isLoading?: boolean
}

export function ChallengeChat({
  sandboxSystemPrompt,
  maxExchanges = 8,
  onSubmit,
  isLoading,
}: ChallengeChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [exchangeCount, setExchangeCount] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 120)}px`
    }
  }, [input])

  const handleSend = async () => {
    const trimmed = input.trim()
    if (!trimmed || isStreaming || exchangeCount >= maxExchanges) return

    const userMessage: ChatMessage = { role: 'user', content: trimmed }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setIsStreaming(true)
    setExchangeCount(prev => prev + 1)

    try {
      const res = await fetch('/api/challenge/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          sandboxSystemPrompt,
          exchangeCount: exchangeCount + 1,
        }),
      })

      if (!res.ok) throw new Error('Chat failed')

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No reader')

      const decoder = new TextDecoder()
      let assistantContent = ''

      // Add placeholder assistant message
      setMessages(prev => [...prev, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const text = decoder.decode(value, { stream: true })
        const lines = text.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const data = JSON.parse(line.slice(6))
            if (data.content) {
              assistantContent += data.content
              setMessages(prev => {
                const updated = [...prev]
                updated[updated.length - 1] = {
                  role: 'assistant',
                  content: assistantContent,
                }
                return updated
              })
            }
          } catch {
            // ignore parse errors
          }
        }
      }
    } catch (err) {
      console.error('Challenge chat error:', err)
      setMessages(prev => [
        ...prev.filter(m => !(m.role === 'assistant' && m.content === '')),
        { role: 'assistant', content: 'Désolé, une erreur est survenue. Réessaie.' },
      ])
    } finally {
      setIsStreaming(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const limitReached = exchangeCount >= maxExchanges
  const hasConversation = messages.length >= 2 // at least 1 exchange

  return (
    <div className="flex flex-col h-full">
      {/* Chat messages area */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-3 min-h-[200px] max-h-[350px]">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
            <div className="w-12 h-12 rounded-full bg-brand-blue-soft flex items-center justify-center mb-3">
              <MessageSquare className="h-6 w-6 text-brand-blue" />
            </div>
            <p className="text-sm font-medium mb-1">Sandbox IA</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Écris ton prompt ci-dessous et observe la réponse de l&apos;IA.
              <br />
              Tu as <strong>{maxExchanges} échanges</strong> pour réussir ta mission.
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={cn(
              'flex gap-2',
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            )}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-brand-blue-soft flex items-center justify-center flex-shrink-0 mt-0.5">
                <Bot className="h-3.5 w-3.5 text-brand-blue" />
              </div>
            )}
            <div
              className={cn(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-brand-orange text-white rounded-br-md'
                  : 'bg-muted rounded-bl-md'
              )}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-full bg-brand-orange-soft flex items-center justify-center flex-shrink-0 mt-0.5">
                <User className="h-3.5 w-3.5 text-brand-orange" />
              </div>
            )}
          </div>
        ))}

        {isStreaming && messages[messages.length - 1]?.content === '' && (
          <div className="flex gap-2 items-center">
            <div className="w-7 h-7 rounded-full bg-brand-blue-soft flex items-center justify-center flex-shrink-0">
              <Bot className="h-3.5 w-3.5 text-brand-blue" />
            </div>
            <div className="bg-muted rounded-2xl rounded-bl-md px-3.5 py-2.5">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Exchange counter */}
      <div className="text-center py-1.5">
        <span className={cn(
          'text-xs font-medium',
          limitReached ? 'text-brand-pink' : 'text-muted-foreground'
        )}>
          {exchangeCount}/{maxExchanges} échanges
          {limitReached && ' — limite atteinte'}
        </span>
      </div>

      {/* Input area */}
      {!limitReached && (
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Écris ton prompt ici..."
            rows={1}
            disabled={isStreaming}
            className="flex-1 rounded-xl border bg-muted/50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/30 resize-none disabled:opacity-50"
          />
          <Button
            type="button"
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            className="rounded-xl h-10 w-10 p-0 bg-brand-orange hover:bg-brand-orange/90 disabled:opacity-40 flex-shrink-0"
          >
            {isStreaming
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <Send className="h-4 w-4" />
            }
          </Button>
        </div>
      )}

      {/* Submit button — visible once there's at least 1 exchange */}
      {hasConversation && (
        <Button
          type="button"
          onClick={() => onSubmit(messages)}
          disabled={isLoading || isStreaming}
          className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-pink hover:bg-brand-pink/90 text-white disabled:opacity-40 mt-3"
        >
          {isLoading
            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Évaluation en cours...</>
            : 'Soumettre mon travail'
          }
        </Button>
      )}
    </div>
  )
}
