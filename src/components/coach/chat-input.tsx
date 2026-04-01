'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Square, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ChatInputProps {
  onSend: (message: string) => void
  isLoading: boolean
  onStopGeneration: () => void
  // Audio
  isRecording?: boolean
  isTranscribing?: boolean
  onStartRecording?: () => void
  onStopRecording?: () => Promise<string | null>
  onCancelRecording?: () => void
}

export function ChatInput({
  onSend,
  isLoading,
  onStopGeneration,
  isRecording = false,
  isTranscribing = false,
  onStartRecording,
  onStopRecording,
  onCancelRecording,
}: ChatInputProps) {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-resize du textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px'
    }
  }, [input])

  const handleSend = () => {
    if (!input.trim() || isLoading) return
    onSend(input.trim())
    setInput('')
    // Reset la hauteur
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleVoiceToggle = async () => {
    if (isRecording) {
      // Arrêter et transcrire
      if (onStopRecording) {
        const text = await onStopRecording()
        if (text) {
          onSend(text)
        }
      }
    } else {
      // Démarrer l'enregistrement
      onStartRecording?.()
    }
  }

  return (
    <div className="border-t bg-background p-3">
      {/* Indicateur d'enregistrement */}
      {isRecording && (
        <div className="flex items-center gap-2 mb-2 px-2 py-1 bg-red-50 dark:bg-red-950 rounded-lg text-sm text-red-600 dark:text-red-400">
          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          Enregistrement en cours...
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-6 text-xs"
            onClick={onCancelRecording}
          >
            Annuler
          </Button>
        </div>
      )}

      {isTranscribing && (
        <div className="flex items-center gap-2 mb-2 px-2 py-1 bg-blue-50 dark:bg-blue-950 rounded-lg text-sm text-blue-600 dark:text-blue-400">
          <Loader2 className="h-3 w-3 animate-spin" />
          Transcription en cours...
        </div>
      )}

      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isRecording ? 'Parlez...' : 'Votre message...'}
          disabled={isRecording || isTranscribing}
          rows={1}
          className={cn(
            'flex-1 resize-none rounded-xl border bg-muted/50 px-4 py-2.5 text-sm',
            'focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary',
            'placeholder:text-muted-foreground/60',
            'disabled:opacity-50'
          )}
        />

        {/* Bouton micro */}
        {onStartRecording && (
          <Button
            variant={isRecording ? 'destructive' : 'ghost'}
            size="icon"
            className="h-10 w-10 rounded-xl flex-shrink-0"
            onClick={handleVoiceToggle}
            disabled={isTranscribing}
          >
            {isRecording ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </Button>
        )}

        {/* Bouton envoyer / stop */}
        {isLoading ? (
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-xl flex-shrink-0"
            onClick={onStopGeneration}
          >
            <Square className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            size="icon"
            className="h-10 w-10 rounded-xl flex-shrink-0"
            onClick={handleSend}
            disabled={!input.trim() || isRecording || isTranscribing}
          >
            <Send className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
