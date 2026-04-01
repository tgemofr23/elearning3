'use client'

import { cn } from '@/lib/utils'
import { Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Message } from '@/hooks/use-coach'

interface ChatBubbleProps {
  message: Message
  onSpeak?: (text: string) => void
  isSpeaking?: boolean
}

export function ChatBubble({ message, onSpeak, isSpeaking }: ChatBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex gap-2 max-w-[85%]', isUser ? 'ml-auto' : 'mr-auto')}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mt-1">
          <span className="text-sm">🧠</span>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
            isUser
              ? 'bg-primary text-primary-foreground rounded-br-sm'
              : 'bg-muted rounded-bl-sm',
            message.isStreaming && 'animate-pulse'
          )}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
          {message.isStreaming && message.content === '' && (
            <span className="inline-flex gap-1">
              <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </span>
          )}
        </div>

        {/* Bouton TTS pour les messages assistant */}
        {!isUser && message.content && !message.isStreaming && onSpeak && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start h-6 px-2 text-xs text-muted-foreground"
            onClick={() => onSpeak(message.content)}
          >
            <Volume2 className={cn('h-3 w-3 mr-1', isSpeaking && 'text-primary animate-pulse')} />
            Écouter
          </Button>
        )}
      </div>
    </div>
  )
}
