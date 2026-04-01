'use client'

import { useState, useRef, useEffect } from 'react'
import { Check, X, Lightbulb, ArrowRight, BookOpen, HelpCircle, Zap, MessageSquare, Loader2, Play, Headphones, Image as ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ChallengeChat } from '@/components/session/challenge-chat'
import { SimulationAtom as SimulationAtomComponent } from '@/components/session/simulation-atom'
import { VideoCapsuleAtom } from '@/components/session/video-capsule-atom'
import { AudioCapsuleAtom } from '@/components/session/audio-capsule-atom'
import { ImageCapsuleAtom } from '@/components/session/image-capsule-atom'
import { cn } from '@/lib/utils'
import type { LearningAtom } from '@/types/database'

interface AtomRendererProps {
  atom: LearningAtom
  onComplete: (response: Record<string, unknown>, score?: number) => void
  isLoading?: boolean
}

export function AtomRenderer({ atom, onComplete, isLoading }: AtomRendererProps) {
  switch (atom.type) {
    case 'notion':
      return <NotionAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'question':
      return <QuestionAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'recall':
      return <RecallAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'case_study':
      return <CaseStudyAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'simulation':
      return <SimulationAtomComponent atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'real_challenge':
      return <RealChallengeAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'video_capsule':
      return <VideoCapsuleAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'audio_capsule':
      return <AudioCapsuleAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    case 'image_capsule':
      return <ImageCapsuleAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
    default:
      return <NotionAtom atom={atom} onComplete={onComplete} isLoading={isLoading} />
  }
}

// --- Type icons ---
const typeConfig: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  notion: { icon: BookOpen, color: 'text-brand-blue', label: 'Notion' },
  question: { icon: HelpCircle, color: 'text-brand-orange', label: 'Question' },
  recall: { icon: Zap, color: 'text-brand-purple', label: 'Rappel' },
  case_study: { icon: MessageSquare, color: 'text-brand-green', label: 'Cas pratique' },
  real_challenge: { icon: Zap, color: 'text-brand-pink', label: 'Défi réel' },
  simulation: { icon: MessageSquare, color: 'text-brand-purple', label: 'Simulation' },
  video_capsule: { icon: Play, color: 'text-brand-blue', label: 'Vidéo' },
  audio_capsule: { icon: Headphones, color: 'text-brand-purple', label: 'Audio' },
  image_capsule: { icon: ImageIcon, color: 'text-brand-green', label: 'Image' },
}

function AtomHeader({ atom }: { atom: LearningAtom }) {
  const config = typeConfig[atom.type] || typeConfig.notion
  const Icon = config.icon
  return (
    <div className="flex items-center gap-2 mb-4">
      <Icon className={cn('h-5 w-5', config.color)} />
      <span className={cn('text-sm font-semibold uppercase tracking-wide', config.color)}>
        {config.label}
      </span>
      <span className="text-xs text-muted-foreground ml-auto">
        {Math.ceil(atom.duration_seconds / 60)} min
      </span>
    </div>
  )
}

// --- NOTION ---
function NotionAtom({ atom, onComplete, isLoading }: { atom: LearningAtom; onComplete: (r: Record<string, unknown>) => void; isLoading?: boolean }) {
  const content = atom.content as unknown as {
    explanation: string
    example?: string
    counter_example?: string
    key_takeaway?: string
  }

  return (
    <div className="space-y-4">
      <AtomHeader atom={atom} />

      <div className="bg-card rounded-2xl p-5 border space-y-4">
        <p className="text-sm leading-relaxed">{content.explanation}</p>

        {content.example && (
          <div className="rounded-xl p-4" style={{ background: 'linear-gradient(135deg, #e3f0ff 0%, #c7dff7 100%)' }}>
            <p className="text-xs font-semibold text-brand-blue mb-1.5 flex items-center gap-1">
              <Lightbulb className="h-3.5 w-3.5" /> Exemple
            </p>
            <p className="text-sm leading-relaxed">{content.example}</p>
          </div>
        )}

        {content.counter_example && (
          <div className="rounded-xl p-4" style={{ background: 'linear-gradient(135deg, #ffe8e5 0%, #ffd4cf 100%)' }}>
            <p className="text-xs font-semibold text-brand-pink mb-1.5 flex items-center gap-1">
              <X className="h-3.5 w-3.5" /> Contre-exemple
            </p>
            <p className="text-sm leading-relaxed">{content.counter_example}</p>
          </div>
        )}

        {content.key_takeaway && (
          <div className="rounded-xl p-4 bg-brand-orange-soft border border-brand-orange/20">
            <p className="text-xs font-semibold text-brand-orange mb-1.5">A retenir</p>
            <p className="text-sm font-medium leading-relaxed">{content.key_takeaway}</p>
          </div>
        )}
      </div>

      <Button
        onClick={() => onComplete({ viewed: true })}
        disabled={isLoading}
        className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90 disabled:opacity-70"
      >
        {isLoading
          ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Chargement...</>
          : <>Compris, on continue <ArrowRight className="h-4 w-4 ml-2" /></>
        }
      </Button>
    </div>
  )
}

// --- QUESTION (MCQ) ---
function QuestionAtom({ atom, onComplete, isLoading }: { atom: LearningAtom; onComplete: (r: Record<string, unknown>, s?: number) => void; isLoading?: boolean }) {
  const content = atom.content as unknown as {
    type: string
    question: string
    options?: Array<{ text: string; correct: boolean; feedback: string }>
    rubric?: string
  }

  const [selected, setSelected] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [textAnswer, setTextAnswer] = useState('')
  const feedbackRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to show feedback + Continuer button after MCQ submit
  useEffect(() => {
    if (submitted && feedbackRef.current) {
      setTimeout(() => {
        feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
      }, 150)
    }
  }, [submitted])

  const isMCQ = content.type === 'mcq' && content.options

  const handleSubmitMCQ = () => {
    if (selected === null || !content.options) return
    setSubmitted(true)
  }

  const handleContinueMCQ = () => {
    if (selected === null || !content.options) return
    const option = content.options[selected]
    onComplete(
      { selectedIndex: selected, text: option.text },
      option.correct ? 100 : 0
    )
  }

  const handleSubmitOpen = () => {
    if (!textAnswer.trim()) return
    onComplete({ text: textAnswer })
  }

  // MCQ
  if (isMCQ && content.options) {
    const selectedOption = selected !== null ? content.options[selected] : null
    return (
      <div className="space-y-4">
        <AtomHeader atom={atom} />

        <div className="bg-card rounded-2xl p-5 border">
          <p className="text-base font-medium leading-relaxed mb-5">{content.question}</p>

          <div className="space-y-3">
            {content.options.map((option, idx) => {
              const isSelected = selected === idx
              const isCorrect = option.correct
              const showResult = submitted

              // After submission, hide unselected wrong options to save space
              if (showResult && !isSelected && !isCorrect) return null

              return (
                <button
                  key={idx}
                  onClick={() => !submitted && setSelected(idx)}
                  disabled={submitted}
                  className={cn(
                    'w-full text-left rounded-xl p-4 border-2 transition-all text-sm',
                    !showResult && isSelected && 'border-brand-orange bg-brand-orange-soft',
                    !showResult && !isSelected && 'border-border hover:border-brand-orange/50',
                    showResult && isCorrect && 'border-brand-green bg-brand-green-soft',
                    showResult && isSelected && !isCorrect && 'border-brand-pink bg-brand-pink-soft',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      'w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5',
                      !showResult && isSelected && 'border-brand-orange bg-brand-orange',
                      !showResult && !isSelected && 'border-muted-foreground/30',
                      showResult && isCorrect && 'border-brand-green bg-brand-green',
                      showResult && isSelected && !isCorrect && 'border-brand-pink bg-brand-pink',
                    )}>
                      {showResult && isCorrect && <Check className="h-3.5 w-3.5 text-white" />}
                      {showResult && isSelected && !isCorrect && <X className="h-3.5 w-3.5 text-white" />}
                      {!showResult && isSelected && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                    </div>
                    <span className="leading-relaxed">{option.text}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Feedback */}
        {submitted && selectedOption && (
          <div className={cn(
            'rounded-2xl p-4',
            selectedOption.correct
              ? 'bg-brand-green-soft border border-brand-green/20'
              : 'bg-brand-pink-soft border border-brand-pink/20'
          )}>
            <p className="text-sm font-medium mb-1 flex items-center gap-1.5">
              {selectedOption.correct
                ? <><Check className="h-4 w-4 text-brand-green" /> Bonne réponse !</>
                : <><X className="h-4 w-4 text-brand-pink" /> Pas tout à fait</>
              }
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">{selectedOption.feedback}</p>
          </div>
        )}

        {!submitted ? (
          <Button
            onClick={handleSubmitMCQ}
            disabled={selected === null}
            className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90 disabled:opacity-40"
          >
            Valider
          </Button>
        ) : (
          <div ref={feedbackRef}>
            <Button
              onClick={handleContinueMCQ}
              className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90"
            >
              Continuer <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}
      </div>
    )
  }

  // Open question
  return (
    <div className="space-y-4">
      <AtomHeader atom={atom} />

      <div className="bg-card rounded-2xl p-5 border">
        <p className="text-base font-medium leading-relaxed mb-4">{content.question}</p>
        <textarea
          value={textAnswer}
          onChange={(e) => setTextAnswer(e.target.value)}
          placeholder="Écris ta réponse ici..."
          rows={4}
          className="w-full rounded-xl border bg-muted/50 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/30 resize-none"
        />
      </div>

      <Button
        onClick={handleSubmitOpen}
        disabled={!textAnswer.trim() || isLoading}
        className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90 disabled:opacity-40"
      >
        {isLoading ? 'Évaluation en cours...' : 'Valider ma réponse'}
      </Button>
    </div>
  )
}

// --- RECALL ---
function RecallAtom({ atom, onComplete, isLoading }: { atom: LearningAtom; onComplete: (r: Record<string, unknown>) => void; isLoading?: boolean }) {
  const content = atom.content as unknown as {
    prompt: string
    hints: string[]
  }

  const [answer, setAnswer] = useState('')
  const [hintIndex, setHintIndex] = useState(-1)

  return (
    <div className="space-y-4">
      <AtomHeader atom={atom} />

      <div className="bg-card rounded-2xl p-5 border">
        <div className="rounded-xl p-4 mb-4" style={{ background: 'linear-gradient(135deg, #f0e6ff 0%, #e1d5f5 100%)' }}>
          <p className="text-base font-medium leading-relaxed">{content.prompt}</p>
        </div>

        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="De mémoire, qu'est-ce que tu retiens ?"
          rows={3}
          className="w-full rounded-xl border bg-muted/50 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/30 resize-none"
        />

        {/* Hints */}
        {content.hints && content.hints.length > 0 && hintIndex < content.hints.length - 1 && (
          <button
            onClick={() => setHintIndex(prev => prev + 1)}
            className="text-sm text-brand-purple font-medium mt-2 flex items-center gap-1"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {hintIndex === -1 ? 'Besoin d\'un indice ?' : 'Encore un indice'}
          </button>
        )}

        {hintIndex >= 0 && content.hints && (
          <div className="mt-2 space-y-1.5">
            {content.hints.slice(0, hintIndex + 1).map((hint, i) => (
              <p key={i} className="text-sm text-brand-purple bg-brand-purple-soft rounded-lg px-3 py-2">
                {hint}
              </p>
            ))}
          </div>
        )}
      </div>

      <Button
        onClick={() => onComplete({ text: answer, hintsUsed: hintIndex + 1 })}
        disabled={!answer.trim() || isLoading}
        className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-purple hover:bg-brand-purple/90 text-white disabled:opacity-40"
      >
        {isLoading ? 'Évaluation...' : 'Vérifier'}
      </Button>
    </div>
  )
}

// --- CASE STUDY ---
function CaseStudyAtom({ atom, onComplete, isLoading }: { atom: LearningAtom; onComplete: (r: Record<string, unknown>) => void; isLoading?: boolean }) {
  const content = atom.content as unknown as {
    scenario: string
    context: string
    questions: Array<{ question: string }>
  }

  const [answers, setAnswers] = useState<Record<number, string>>({})

  return (
    <div className="space-y-4">
      <AtomHeader atom={atom} />

      <div className="bg-card rounded-2xl p-5 border space-y-4">
        <div className="rounded-xl p-4" style={{ background: 'linear-gradient(135deg, #e0f9ea 0%, #c5f0d5 100%)' }}>
          <p className="text-xs font-semibold text-brand-green mb-1.5">Scénario</p>
          <p className="text-sm leading-relaxed">{content.scenario}</p>
          {content.context && (
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{content.context}</p>
          )}
        </div>

        {content.questions?.map((q, i) => (
          <div key={i}>
            <p className="text-sm font-medium mb-2">{q.question}</p>
            <textarea
              value={answers[i] || ''}
              onChange={(e) => setAnswers(prev => ({ ...prev, [i]: e.target.value }))}
              placeholder="Ta réponse..."
              rows={3}
              className="w-full rounded-xl border bg-muted/50 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/30 resize-none"
            />
          </div>
        ))}
      </div>

      <Button
        onClick={() => onComplete({ answers })}
        disabled={Object.values(answers).every(a => !a.trim()) || isLoading}
        className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-green hover:bg-brand-green/90 text-white disabled:opacity-40"
      >
        {isLoading ? 'Évaluation...' : 'Soumettre'}
      </Button>
    </div>
  )
}

// --- REAL CHALLENGE (with embedded AI sandbox) ---
function RealChallengeAtom({ atom, onComplete, isLoading }: { atom: LearningAtom; onComplete: (r: Record<string, unknown>) => void; isLoading?: boolean }) {
  const content = atom.content as unknown as {
    mission: string
    instructions: string
    reflection_questions?: string[]
    sandbox_system_prompt?: string
    evaluation_criteria?: string
    max_exchanges?: number
  }

  const [showChat, setShowChat] = useState(false)

  // Build a default sandbox system prompt if none provided
  const sandboxSystemPrompt = content.sandbox_system_prompt ||
    `Tu es un assistant IA généraliste. L'utilisateur va te soumettre des prompts dans le cadre d'un exercice. Réponds naturellement et utilement.`

  const handleChatSubmit = (conversation: Array<{ role: 'user' | 'assistant'; content: string }>) => {
    onComplete({
      type: 'challenge_chat',
      conversation,
      mission: content.mission,
      evaluationCriteria: content.evaluation_criteria || null,
    })
  }

  return (
    <div className="space-y-4">
      <AtomHeader atom={atom} />

      {/* Mission card — always visible */}
      <div className="bg-card rounded-2xl p-5 border space-y-4">
        <div className="rounded-xl p-4" style={{ background: 'linear-gradient(135deg, #ffe8e5 0%, #ffd4cf 100%)' }}>
          <p className="text-xs font-semibold text-brand-pink mb-1.5">Mission</p>
          <p className="text-sm font-medium leading-relaxed">{content.mission}</p>
        </div>

        {!showChat && (
          <>
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">Instructions</p>
              <p className="text-sm leading-relaxed whitespace-pre-line">{content.instructions}</p>
            </div>

            {content.reflection_questions && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">Points d&apos;attention</p>
                <ul className="space-y-1">
                  {content.reflection_questions.map((q, i) => (
                    <li key={i} className="text-sm text-muted-foreground">• {q}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      {/* Chat or Start button */}
      {!showChat ? (
        <Button
          type="button"
          onClick={() => setShowChat(true)}
          className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-pink hover:bg-brand-pink/90 text-white"
        >
          <MessageSquare className="h-4 w-4 mr-2" />
          Ouvrir le sandbox IA
        </Button>
      ) : (
        <div className="bg-card rounded-2xl p-4 border">
          <ChallengeChat
            sandboxSystemPrompt={sandboxSystemPrompt}
            maxExchanges={content.max_exchanges || 8}
            onSubmit={handleChatSubmit}
            isLoading={isLoading}
          />
        </div>
      )}
    </div>
  )
}
