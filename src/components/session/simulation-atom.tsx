'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Bot, User, Loader2, Users, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SimulationDebrief } from './simulation-debrief'
import { cn } from '@/lib/utils'
import type { LearningAtom, SimulationContent } from '@/types/database'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface SimulationAtomProps {
  atom: LearningAtom
  onComplete: (response: Record<string, unknown>, score?: number) => void
  isLoading?: boolean
}

type SimPhase = 'intro' | 'chat' | 'debrief'

export function SimulationAtom({ atom, onComplete, isLoading }: SimulationAtomProps) {
  const content = atom.content as unknown as SimulationContent
  const [phase, setPhase] = useState<SimPhase>('intro')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [exchangeCount, setExchangeCount] = useState(0)
  const [debriefData, setDebriefData] = useState<{
    score: number
    strengths: string[]
    improvements: string[]
    summary: string
  } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const maxTurns = content.max_turns || 8

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 120)}px`
    }
  }, [input])

  const handleSend = async () => {
    const trimmed = input.trim()
    if (!trimmed || isStreaming || exchangeCount >= maxTurns) return

    const userMessage: ChatMessage = { role: 'user', content: trimmed }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setIsStreaming(true)
    setExchangeCount(prev => prev + 1)

    try {
      const res = await fetch('/api/simulation/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          systemPrompt: content.system_prompt,
          context: content.context,
          roleDescription: content.role_description,
          exchangeCount: exchangeCount + 1,
          maxTurns,
        }),
      })

      if (!res.ok) throw new Error('Simulation chat failed')

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No reader')

      const decoder = new TextDecoder()
      let assistantContent = ''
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
      console.error('Simulation chat error:', err)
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

  const handleEndSimulation = async () => {
    // Request a debrief from the API
    setIsStreaming(true)
    try {
      const res = await fetch('/api/simulation/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          systemPrompt: content.system_prompt,
          context: content.context,
          roleDescription: content.role_description,
          evaluationCriteria: content.evaluation_criteria,
          requestDebrief: true,
        }),
      })

      if (!res.ok) throw new Error('Debrief failed')
      const data = await res.json()

      setDebriefData({
        score: data.score ?? 60,
        strengths: data.strengths ?? [],
        improvements: data.improvements ?? [],
        summary: data.summary ?? 'Simulation terminée.',
      })
      setPhase('debrief')
    } catch {
      // Fallback debrief
      setDebriefData({
        score: 50,
        strengths: ['Participation active'],
        improvements: ['Essaie d\'approfondir tes réponses'],
        summary: 'Simulation terminée. L\'évaluation détaillée n\'a pas pu être générée.',
      })
      setPhase('debrief')
    } finally {
      setIsStreaming(false)
    }
  }

  const handleDebriefContinue = () => {
    onComplete({
      type: 'simulation',
      conversation: messages,
      exchangeCount,
      debrief: debriefData,
    }, debriefData?.score)
  }

  const limitReached = exchangeCount >= maxTurns

  // === INTRO PHASE ===
  if (phase === 'intro') {
    return (
      <div className="space-y-4">
        {/* Context card */}
        <div className="bg-card rounded-2xl p-5 border space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Users className="h-5 w-5 text-brand-purple" />
            <span className="text-sm font-semibold uppercase tracking-wide text-brand-purple">
              Simulation
            </span>
          </div>

          <div className="rounded-xl p-4" style={{ background: 'linear-gradient(135deg, #f0e6ff 0%, #e1d5f5 100%)' }}>
            <p className="text-xs font-semibold text-brand-purple mb-1.5">Personnage</p>
            <p className="text-sm leading-relaxed">{content.role_description}</p>
          </div>

          <div className="rounded-xl p-4 bg-muted/50">
            <p className="text-xs font-semibold text-muted-foreground mb-1.5">Situation</p>
            <p className="text-sm leading-relaxed">{content.context}</p>
          </div>

          {content.evaluation_criteria && content.evaluation_criteria.length > 0 && (
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
              <p>Tu seras évalué(e) sur : {content.evaluation_criteria.join(', ')}</p>
            </div>
          )}
        </div>

        <Button
          onClick={() => setPhase('chat')}
          className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-purple hover:bg-brand-purple/90 text-white"
        >
          Démarrer la simulation
        </Button>
      </div>
    )
  }

  // === DEBRIEF PHASE ===
  if (phase === 'debrief' && debriefData) {
    return (
      <SimulationDebrief
        score={debriefData.score}
        strengths={debriefData.strengths}
        improvements={debriefData.improvements}
        summary={debriefData.summary}
        exchangeCount={exchangeCount}
        onContinue={handleDebriefContinue}
        isLoading={isLoading}
      />
    )
  }

  // === CHAT PHASE ===
  return (
    <div className="space-y-3">
      {/* Mini context reminder */}
      <div className="flex items-center gap-2 px-1">
        <div className="w-8 h-8 rounded-full bg-brand-purple-soft flex items-center justify-center">
          <Users className="h-4 w-4 text-brand-purple" />
        </div>
        <div>
          <p className="text-xs font-semibold text-brand-purple">
            {content.role_description?.split('.')[0] || 'Personnage'}
          </p>
          <p className="text-[10px] text-muted-foreground">
            {exchangeCount}/{maxTurns} échanges
          </p>
        </div>
      </div>

      {/* Chat area */}
      <div className="bg-card rounded-2xl p-4 border">
        <div className="overflow-y-auto space-y-3 min-h-[200px] max-h-[350px]">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">
                La simulation commence. Parle au personnage...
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
                <div className="w-7 h-7 rounded-full bg-brand-purple-soft flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Bot className="h-3.5 w-3.5 text-brand-purple" />
                </div>
              )}
              <div
                className={cn(
                  'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                  msg.role === 'user'
                    ? 'bg-brand-purple text-white rounded-br-md'
                    : 'bg-muted rounded-bl-md'
                )}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-brand-purple-soft/50 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <User className="h-3.5 w-3.5 text-brand-purple" />
                </div>
              )}
            </div>
          ))}

          {isStreaming && messages[messages.length - 1]?.content === '' && (
            <div className="flex gap-2 items-center">
              <div className="w-7 h-7 rounded-full bg-brand-purple-soft flex items-center justify-center flex-shrink-0">
                <Bot className="h-3.5 w-3.5 text-brand-purple" />
              </div>
              <div className="bg-muted rounded-2xl rounded-bl-md px-3.5 py-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        {!limitReached && (
          <div className="flex gap-2 items-end mt-3 pt-3 border-t">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ta réponse au personnage..."
              rows={1}
              disabled={isStreaming}
              className="flex-1 rounded-xl border bg-muted/50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/30 resize-none disabled:opacity-50"
            />
            <Button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
              className="rounded-xl h-10 w-10 p-0 bg-brand-purple hover:bg-brand-purple/90 disabled:opacity-40 flex-shrink-0"
            >
              {isStreaming
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Send className="h-4 w-4" />
              }
            </Button>
          </div>
        )}
      </div>

      {/* End simulation button */}
      {messages.length >= 2 && (
        <Button
          type="button"
          onClick={handleEndSimulation}
          disabled={isStreaming}
          className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-purple hover:bg-brand-purple/90 text-white disabled:opacity-40"
        >
          {isStreaming ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyse en cours...</>
          ) : limitReached ? (
            'Voir le débrief'
          ) : (
            'Terminer et voir le débrief'
          )}
        </Button>
      )}
    </div>
  )
}
