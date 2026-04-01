'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { X, Trophy, ArrowRight, SkipForward } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AtomRenderer } from '@/components/session/atom-renderer'
import { DecisionReasonBanner } from '@/components/session/decision-reason-banner'
import { Mascot } from '@/components/shared/mascot'
import { XPToastQueue } from '@/components/shared/xp-toast'
import { cn } from '@/lib/utils'
import type { LearningAtom, SessionMode } from '@/types/database'

type SessionState = 'loading' | 'active' | 'feedback' | 'complete' | 'error'

interface SessionData {
  sessionId: string
  atom: LearningAtom | null
  decision: {
    action: string
    reason: string
    competencyId: string | null
  } | null
}

export default function SessionPage() {
  const { mode } = useParams<{ mode: string }>()
  const router = useRouter()
  const searchParams = useSearchParams()
  const courseId = searchParams.get('course') || undefined
  const [state, setState] = useState<SessionState>('loading')
  const [session, setSession] = useState<SessionData | null>(null)
  const [atomsCompleted, setAtomsCompleted] = useState(0)
  const [feedback, setFeedback] = useState<{ score: number; feedback: string; isCorrect: boolean } | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string>('')
  const [xpEvents, setXpEvents] = useState<Array<{ xp: number; label: string }>>([])
  const [totalXP, setTotalXP] = useState(0)

  const maxAtoms = mode === 'quick' ? 3 : mode === 'sprint' ? 5 : 15
  const isSprint = mode === 'sprint' || mode === 'quick'
  const sessionMode: SessionMode = mode === 'quick' ? 'quick' : mode === 'sprint' ? 'sprint' : 'practice'

  // Démarrer la session
  useEffect(() => {
    let cancelled = false

    const startSession = async () => {
      try {
        console.log('[Session] Starting session, mode:', sessionMode)
        const res = await fetch('/api/session/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: sessionMode, device: 'mobile', courseId }),
        })

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          throw new Error(errData.error || `HTTP ${res.status}`)
        }

        const data = await res.json()
        console.log('[Session] API response:', JSON.stringify(data).slice(0, 500))

        if (cancelled) return

        setSession({
          sessionId: data.sessionId,
          atom: data.atom,
          decision: data.decision,
        })

        if (data.atom) {
          console.log('[Session] Got atom, switching to active. Type:', data.atom.type)
          setState('active')
        } else {
          console.log('[Session] No atom returned, session complete')
          setState('complete')
        }
      } catch (err) {
        console.error('[Session] Start error:', err)
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Erreur inconnue')
          setState('error')
        }
      }
    }

    startSession()
    return () => { cancelled = true }
  }, [sessionMode, courseId])

  // Soumettre une réponse
  const handleAtomComplete = useCallback(async (response: Record<string, unknown>, directScore?: number) => {
    if (!session?.atom || !session?.sessionId) return

    setIsEvaluating(true)

    try {
      const res = await fetch('/api/coach/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          atomId: session.atom.id,
          sessionId: session.sessionId,
          userResponse: response,
          timeSpentSeconds: 30,
          courseId,
        }),
      })

      if (!res.ok) throw new Error('Evaluation failed')

      const data = await res.json()
      const completed = atomsCompleted + 1

      setAtomsCompleted(completed)

      // Afficher les XP gagnés
      if (data.xpEvents && data.xpEvents.length > 0) {
        setXpEvents(data.xpEvents)
        setTotalXP(prev => prev + (data.totalXPEarned || 0))
      }

      // Si c'est une notion (score direct 100) ou MCQ avec score direct, pas de feedback
      if (directScore === 100 || session.atom.type === 'notion') {
        if (data.sessionComplete || !data.nextAtom) {
          setState('complete')
        } else {
          setSession(prev => prev ? {
            ...prev,
            atom: data.nextAtom,
            decision: data.decision,
          } : null)
        }
      } else {
        // Afficher le feedback
        setFeedback({
          score: data.assessment?.score ?? directScore ?? 50,
          feedback: data.assessment?.feedback ?? '',
          isCorrect: (data.assessment?.score ?? directScore ?? 0) >= 50,
        })

        // Stocker le prochain atome pour après le feedback
        setSession(prev => prev ? {
          ...prev,
          atom: data.nextAtom || null,
          decision: data.decision,
        } : null)

        setState('feedback')
      }
    } catch {
      setState('error')
    } finally {
      setIsEvaluating(false)
    }
  }, [session, atomsCompleted])

  // Continuer après feedback
  const handleContinueAfterFeedback = () => {
    setFeedback(null)
    if (!session?.atom) {
      setState('complete')
    } else {
      setState('active')
    }
  }

  // Passer un atome
  const handleSkip = useCallback(async () => {
    if (!session?.sessionId || !session?.atom) return
    setIsEvaluating(true)
    try {
      const res = await fetch('/api/session/skip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.sessionId,
          atomId: session.atom.id,
        }),
      })
      if (!res.ok) throw new Error('Skip failed')
      const data = await res.json()
      if (!data.nextAtom) {
        setState('complete')
      } else {
        setSession(prev => prev ? {
          ...prev,
          atom: data.nextAtom,
          decision: data.decision,
        } : null)
      }
    } catch {
      // Silently fail — user can keep going
    } finally {
      setIsEvaluating(false)
    }
  }, [session])

  // Quitter la session
  const handleQuit = async () => {
    if (session?.sessionId) {
      await fetch('/api/session/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.sessionId }),
      }).catch(() => {})
    }
    router.push('/dashboard')
  }

  // Fin de session
  const handleFinish = async () => {
    if (session?.sessionId) {
      await fetch('/api/session/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.sessionId }),
      }).catch(() => {})
    }
    router.push('/dashboard')
  }

  // Progress bar
  const progress = Math.min((atomsCompleted / maxAtoms) * 100, 100)

  return (
    <div className="h-[100dvh] flex flex-col bg-background overflow-hidden">
      {/* XP Toast */}
      <XPToastQueue events={xpEvents} />

      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <button onClick={handleQuit} className="p-1">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>

          {/* Progress bar */}
          <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${progress}%`,
                background: isSprint
                  ? 'linear-gradient(90deg, #ff7b03, #ffc940)'
                  : 'linear-gradient(90deg, #b177ed, #7ab8f2)',
              }}
            />
          </div>

          <span className="text-xs font-semibold text-muted-foreground min-w-[3rem] text-right">
            {atomsCompleted}/{maxAtoms}
          </span>

          {state === 'active' && (
            <button
              onClick={handleSkip}
              disabled={isEvaluating}
              className="p-1 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
              title="Passer"
            >
              <SkipForward className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-6 max-w-lg mx-auto w-full overflow-y-auto">
        {/* Loading */}
        {state === 'loading' && (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <Mascot mood="thinking" size="lg" animate />
            <p className="text-muted-foreground text-sm">Préparation de ta session...</p>
          </div>
        )}

        {/* Active — Rendu de l'atome */}
        {state === 'active' && session?.atom && (
          <div className="space-y-3">
            {session.decision?.action && (
              <DecisionReasonBanner
                action={session.decision.action}
                reason={session.decision.reason}
              />
            )}
            <AtomRenderer
              atom={session.atom}
              onComplete={handleAtomComplete}
              isLoading={isEvaluating}
            />
          </div>
        )}

        {/* Feedback */}
        {state === 'feedback' && feedback && (
          <div className="flex flex-col items-center gap-6 py-8 animate-slide-up">
            <Mascot
              mood={feedback.isCorrect ? 'celebrating' : 'encouraging'}
              size="xl"
              animate
            />

            <div className={cn(
              'w-full rounded-2xl p-5 text-center',
              feedback.isCorrect
                ? 'bg-brand-green-soft border border-brand-green/20'
                : 'bg-brand-pink-soft border border-brand-pink/20'
            )}>
              <p className="text-lg font-bold mb-2">
                {feedback.isCorrect ? 'Bien joué !' : 'Continue, tu progresses !'}
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feedback.feedback}
              </p>
              <div className="mt-3 flex items-center justify-center gap-1">
                <span className="text-2xl font-bold" style={{
                  color: feedback.score >= 70 ? '#69e094' : feedback.score >= 40 ? '#ffc940' : '#f47b6a'
                }}>
                  {feedback.score}
                </span>
                <span className="text-sm text-muted-foreground">/100</span>
              </div>
            </div>

            <Button
              onClick={handleContinueAfterFeedback}
              className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90"
            >
              Continuer <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Complete */}
        {state === 'complete' && (
          <div className="flex flex-col items-center justify-center h-full gap-6 py-8 animate-slide-up">
            <Mascot mood="celebrating" size="xl" animate />

            <div className="text-center">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'linear-gradient(135deg, #fff8e1 0%, #fff3cd 100%)' }}>
                <Trophy className="h-8 w-8 text-brand-yellow" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Session terminée !</h2>
              <p className="text-muted-foreground">
                Tu as complété {atomsCompleted} atome{atomsCompleted > 1 ? 's' : ''}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 w-full">
              <div className="rounded-2xl p-4 text-center" style={{ background: 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)' }}>
                <p className="text-2xl font-bold text-brand-orange">{atomsCompleted}</p>
                <p className="text-xs text-muted-foreground">Atomes</p>
              </div>
              <div className="rounded-2xl p-4 text-center" style={{ background: 'linear-gradient(135deg, #f0e6ff 0%, #e1d5f5 100%)' }}>
                <p className="text-2xl font-bold text-brand-purple">
                  {isSprint ? '~3' : '~10'} min
                </p>
                <p className="text-xs text-muted-foreground">Durée</p>
              </div>
              {totalXP > 0 && (
                <div className="rounded-2xl p-4 text-center" style={{ background: 'linear-gradient(135deg, #fff8e1 0%, #fff3cd 100%)' }}>
                  <p className="text-2xl font-bold text-brand-yellow">+{totalXP}</p>
                  <p className="text-xs text-muted-foreground">XP</p>
                </div>
              )}
            </div>

            <Button
              onClick={handleFinish}
              className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90"
            >
              Retour au dashboard
            </Button>
          </div>
        )}

        {/* Error */}
        {state === 'error' && (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <Mascot mood="encouraging" size="lg" />
            <p className="text-muted-foreground text-center">
              Oups, une erreur est survenue.<br />
              {errorMsg && <span className="text-xs block mt-1">{errorMsg}</span>}
            </p>
            <Button onClick={() => router.push('/dashboard')} variant="outline" className="rounded-2xl">
              Retour au dashboard
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
