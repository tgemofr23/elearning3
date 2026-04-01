'use client'

import { useEffect, useRef } from 'react'
import { Brain } from 'lucide-react'
import { useCoach } from '@/hooks/use-coach'
import { useAudioRecorder, useTextToSpeech } from '@/hooks/use-audio'
import { ChatBubble } from './chat-bubble'
import { ChatInput } from './chat-input'

interface CoachChatProps {
  protocol?: string
  competencyId?: string
  competencyTitle?: string
  conversationId?: string
  welcomeMessage?: string
}

export function CoachChat({
  protocol = 'socratic_tutor',
  competencyId,
  competencyTitle,
  conversationId,
  welcomeMessage,
}: CoachChatProps) {
  const {
    messages,
    isLoading,
    error,
    sendMessage,
    stopGeneration,
  } = useCoach({
    protocol,
    competencyId,
    competencyTitle,
    conversationId,
  })

  const {
    isRecording,
    isTranscribing,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useAudioRecorder()

  const { isSpeaking, speak, stop: stopSpeaking } = useTextToSpeech()

  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll vers le bas
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSpeak = (text: string) => {
    if (isSpeaking) {
      stopSpeaking()
    } else {
      speak(text)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
      >
        {/* Message de bienvenue */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-6 gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Brain className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-1">Coach IA</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {welcomeMessage || (
                  competencyTitle
                    ? `Je suis ton coach pour "${competencyTitle}". Pose-moi tes questions ou dis-moi ce que tu veux travailler !`
                    : "Je suis ton coach pédagogique. Je t'accompagne dans ton apprentissage avec des questions, des indices et des explications adaptées à ton niveau."
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {[
                'Explique-moi le concept principal',
                'Je ne comprends pas bien',
                'Donne-moi un exercice',
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => sendMessage(suggestion)}
                  className="px-3 py-1.5 text-xs rounded-full border border-primary/20 text-primary hover:bg-primary/5 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages de conversation */}
        {messages.map((message) => (
          <ChatBubble
            key={message.id}
            message={message}
            onSpeak={handleSpeak}
            isSpeaking={isSpeaking}
          />
        ))}

        {/* Erreur */}
        {error && (
          <div className="mx-auto max-w-[80%] text-center text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2">
            {error}
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput
        onSend={sendMessage}
        isLoading={isLoading}
        onStopGeneration={stopGeneration}
        isRecording={isRecording}
        isTranscribing={isTranscribing}
        onStartRecording={startRecording}
        onStopRecording={stopRecording}
        onCancelRecording={cancelRecording}
      />
    </div>
  )
}
