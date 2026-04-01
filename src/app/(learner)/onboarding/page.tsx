'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  User,
  Target,
  Brain,
  X,
  Plus,
} from 'lucide-react'
import { Mascot } from '@/components/shared/mascot'
import type { AgeRange, LearningGoal, PreferredTone } from '@/types/database'

// --- Types ---

type OnboardingStep = 'identity' | 'motivation' | 'diagnostic' | 'summary'

interface PersonaData {
  display_name: string
  age_range: AgeRange | ''
  profession: string
  interests: string[]
  learning_goal: LearningGoal | ''
  goal_detail: string
  preferred_tone: PreferredTone | ''
}

interface DiagnosticData {
  experience: string
  goal: string
  time: string
  context: string
}

// --- Constants ---

const STEPS: { id: OnboardingStep; icon: React.ElementType; label: string }[] = [
  { id: 'identity', icon: User, label: 'Profil' },
  { id: 'motivation', icon: Target, label: 'Objectif' },
  { id: 'diagnostic', icon: Brain, label: 'Diagnostic' },
  { id: 'summary', icon: Sparkles, label: 'Résumé' },
]

const AGE_RANGES: { value: AgeRange; label: string; emoji: string }[] = [
  { value: 'child', label: 'Enfant (8-12 ans)', emoji: '🧒' },
  { value: 'teen', label: 'Adolescent (13-17)', emoji: '🎒' },
  { value: 'young_adult', label: 'Jeune adulte (18-25)', emoji: '🎓' },
  { value: 'adult', label: 'Adulte (26-55)', emoji: '💼' },
  { value: 'senior', label: 'Senior (56+)', emoji: '🌟' },
]

const GOALS: { value: LearningGoal; label: string; emoji: string }[] = [
  { value: 'professional', label: 'Pour mon travail', emoji: '💼' },
  { value: 'personal', label: 'Pour moi, perso', emoji: '🏠' },
  { value: 'academic', label: 'Pour mes études', emoji: '🎓' },
  { value: 'curiosity', label: 'Par curiosité', emoji: '🔍' },
]

const TONES: { value: PreferredTone; label: string; emoji: string; desc: string }[] = [
  { value: 'casual', label: 'Décontracté', emoji: '😎', desc: 'Tutoiement, langage courant' },
  { value: 'professional', label: 'Professionnel', emoji: '👔', desc: 'Clair et structuré' },
  { value: 'academic', label: 'Académique', emoji: '📚', desc: 'Précis et formel' },
]

const INTEREST_SUGGESTIONS = [
  'Sport', 'Football', 'Musique', 'Cuisine', 'Voyages', 'Tech', 'Gaming',
  'Art', 'Lecture', 'Business', 'Science', 'Nature', 'Mode', 'Cinéma',
  'Marketing', 'Design', 'Finance', 'Santé', 'Éducation', 'Data',
]

const DIAGNOSTIC_QUESTIONS = [
  {
    id: 'experience',
    label: 'Quel est ton niveau actuel ?',
    options: [
      { value: 'never', label: "Je n'ai jamais utilisé", emoji: '🌱' },
      { value: 'beginner', label: "J'ai essayé quelques fois", emoji: '🌿' },
      { value: 'regular', label: "Je l'utilise régulièrement", emoji: '🌳' },
      { value: 'advanced', label: "Je suis à l'aise", emoji: '🚀' },
    ],
  },
  {
    id: 'goal',
    label: 'Que veux-tu apprendre en priorité ?',
    options: [
      { value: 'basics', label: 'Comprendre comment ça marche', emoji: '💡' },
      { value: 'prompts', label: 'Écrire de meilleurs prompts', emoji: '✍️' },
      { value: 'work', label: 'Utiliser au travail', emoji: '💼' },
      { value: 'creative', label: 'Être plus créatif', emoji: '🎨' },
    ],
  },
  {
    id: 'time',
    label: 'Combien de temps peux-tu y consacrer ?',
    options: [
      { value: '3min', label: '3-5 min par jour', emoji: '⚡' },
      { value: '10min', label: '10-15 min par jour', emoji: '📚' },
      { value: 'flexible', label: 'Ça dépend des jours', emoji: '🔄' },
      { value: 'intensive', label: 'Le plus possible !', emoji: '🔥' },
    ],
  },
  {
    id: 'context',
    label: "Dans quel contexte veux-tu l'utiliser ?",
    options: [
      { value: 'personal', label: 'Usage personnel', emoji: '🏠' },
      { value: 'work', label: 'Travail / professionnel', emoji: '🏢' },
      { value: 'study', label: 'Études / formation', emoji: '🎓' },
      { value: 'mixed', label: 'Un peu de tout', emoji: '🌍' },
    ],
  },
]

// --- Component ---

export default function OnboardingPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('identity')
  const [saving, setSaving] = useState(false)
  const [complete, setComplete] = useState(false)

  // Persona data (Steps 1 & 2)
  const [persona, setPersona] = useState<PersonaData>({
    display_name: '',
    age_range: '',
    profession: '',
    interests: [],
    learning_goal: '',
    goal_detail: '',
    preferred_tone: '',
  })

  // Diagnostic data (Step 3)
  const [diagnostic, setDiagnostic] = useState<DiagnosticData>({
    experience: '',
    goal: '',
    time: '',
    context: '',
  })
  const [diagnosticStep, setDiagnosticStep] = useState(0)

  // Interest input
  const [interestInput, setInterestInput] = useState('')
  const interestRef = useRef<HTMLInputElement>(null)

  const stepIndex = STEPS.findIndex(s => s.id === currentStep)
  const progress = ((stepIndex) / STEPS.length) * 100

  // --- Navigation ---

  const goNext = () => {
    const idx = STEPS.findIndex(s => s.id === currentStep)
    if (idx < STEPS.length - 1) {
      setCurrentStep(STEPS[idx + 1].id)
    }
  }

  const goBack = () => {
    const idx = STEPS.findIndex(s => s.id === currentStep)
    if (idx > 0) {
      setCurrentStep(STEPS[idx - 1].id)
    }
  }

  // --- Interest management ---

  const addInterest = (interest: string) => {
    const trimmed = interest.trim()
    if (trimmed && persona.interests.length < 5 && !persona.interests.includes(trimmed)) {
      setPersona(p => ({ ...p, interests: [...p.interests, trimmed] }))
    }
    setInterestInput('')
    interestRef.current?.focus()
  }

  const removeInterest = (interest: string) => {
    setPersona(p => ({ ...p, interests: p.interests.filter(i => i !== interest) }))
  }

  // --- Diagnostic ---

  const handleDiagnosticSelect = (questionId: string, value: string) => {
    const newDiagnostic = { ...diagnostic, [questionId]: value }
    setDiagnostic(newDiagnostic)

    if (diagnosticStep < DIAGNOSTIC_QUESTIONS.length - 1) {
      setTimeout(() => setDiagnosticStep(diagnosticStep + 1), 300)
    } else {
      // All diagnostic questions answered → go to summary
      setTimeout(() => goNext(), 500)
    }
  }

  // --- Submit ---

  const handleComplete = async () => {
    setSaving(true)

    try {
      const res = await fetch('/api/learner/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona: {
            display_name: persona.display_name || undefined,
            age_range: persona.age_range || undefined,
            profession: persona.profession || undefined,
            industry: persona.profession || undefined, // Same as profession for now
            interests: persona.interests.length > 0 ? persona.interests : undefined,
            learning_goal: persona.learning_goal || undefined,
            goal_detail: persona.goal_detail || undefined,
            preferred_tone: persona.preferred_tone || undefined,
          },
          diagnostic,
        }),
      })

      if (!res.ok) {
        console.error('Onboarding API error:', await res.json().catch(() => ({})))
        router.push('/dashboard')
        return
      }

      setComplete(true)
      setTimeout(() => router.push('/dashboard'), 2000)
    } catch {
      router.push('/dashboard')
    }
  }

  // --- Render: Complete ---

  if (complete) {
    const name = persona.display_name || ''
    return (
      <div className="min-h-[80dvh] flex flex-col items-center justify-center gap-6 px-6 text-center animate-slide-up">
        <div className="relative">
          <Mascot mood="celebrating" size="lg" />
          <div className="absolute -top-2 -right-2">
            <Sparkles className="h-6 w-6 text-brand-yellow animate-pulse" />
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold mb-2">
            C&apos;est parti{name ? ` ${name}` : ''} ! 🎉
          </h1>
          <p className="text-muted-foreground">
            Ton parcours personnalisé est prêt.
          </p>
        </div>
        <div className="flex items-center gap-2 text-brand-green">
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-sm font-medium">Profil configuré</span>
        </div>
      </div>
    )
  }

  // --- Render: Saving ---

  if (saving) {
    return (
      <div className="min-h-[80dvh] flex flex-col items-center justify-center gap-6 px-6 text-center">
        <Mascot mood="thinking" size="lg" />
        <div>
          <h2 className="text-xl font-bold mb-2">Préparation de ton parcours...</h2>
          <p className="text-muted-foreground text-sm">
            On adapte tout à ton profil
            {persona.profession ? ` de ${persona.profession.toLowerCase()}` : ''}
          </p>
        </div>
        <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full animate-pulse"
            style={{
              width: '60%',
              background: 'linear-gradient(90deg, #ff7b03, #ffc940)',
            }}
          />
        </div>
      </div>
    )
  }

  // --- Render: Steps ---

  return (
    <div className="min-h-[80dvh] flex flex-col px-4 max-w-lg mx-auto">
      {/* Progress bar */}
      <div className="pt-4 pb-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
          <span>Étape {stepIndex + 1}/{STEPS.length}</span>
          <div className="flex gap-1">
            {STEPS.map((s, i) => {
              const Icon = s.icon
              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${
                    i === stepIndex
                      ? 'bg-brand-orange/10 text-brand-orange font-medium'
                      : i < stepIndex
                        ? 'text-brand-green'
                        : 'text-muted-foreground/50'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{s.label}</span>
                </div>
              )
            })}
          </div>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #ff7b03, #ffc940)',
            }}
          />
        </div>
      </div>

      {/* Step content */}
      <div className="flex-1 flex flex-col py-4" key={currentStep}>
        {currentStep === 'identity' && (
          <StepIdentity
            persona={persona}
            setPersona={setPersona}
            interestInput={interestInput}
            setInterestInput={setInterestInput}
            interestRef={interestRef}
            addInterest={addInterest}
            removeInterest={removeInterest}
          />
        )}

        {currentStep === 'motivation' && (
          <StepMotivation persona={persona} setPersona={setPersona} />
        )}

        {currentStep === 'diagnostic' && (
          <StepDiagnostic
            diagnostic={diagnostic}
            diagnosticStep={diagnosticStep}
            onSelect={handleDiagnosticSelect}
          />
        )}

        {currentStep === 'summary' && (
          <StepSummary persona={persona} diagnostic={diagnostic} />
        )}
      </div>

      {/* Navigation */}
      <div className="pb-6 flex items-center justify-between">
        {stepIndex > 0 ? (
          <button
            onClick={goBack}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-3 w-3" />
            Retour
          </button>
        ) : (
          <div />
        )}

        {currentStep === 'summary' ? (
          <button
            onClick={handleComplete}
            className="px-6 py-3 rounded-2xl font-semibold text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #ff7b03, #ff9a3c)' }}
          >
            C&apos;est parti ! 🚀
          </button>
        ) : currentStep !== 'diagnostic' ? (
          <button
            onClick={goNext}
            className="text-sm font-medium text-brand-orange hover:text-brand-orange/80 transition-colors inline-flex items-center gap-1"
          >
            {currentStep === 'identity' && !persona.display_name && !persona.age_range
              ? 'Passer'
              : 'Continuer'}
            <ArrowRight className="h-3 w-3" />
          </button>
        ) : (
          <button
            onClick={goNext}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
          >
            Passer le diagnostic
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  )
}

// =====================
// STEP 1: Identity
// =====================

function StepIdentity({
  persona,
  setPersona,
  interestInput,
  setInterestInput,
  interestRef,
  addInterest,
  removeInterest,
}: {
  persona: PersonaData
  setPersona: React.Dispatch<React.SetStateAction<PersonaData>>
  interestInput: string
  setInterestInput: (v: string) => void
  interestRef: React.RefObject<HTMLInputElement | null>
  addInterest: (v: string) => void
  removeInterest: (v: string) => void
}) {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3">
        <Mascot mood="happy" size="md" />
        <div>
          <h1 className="text-xl font-bold">Faisons connaissance 👋</h1>
          <p className="text-sm text-muted-foreground">
            Ces infos nous permettent d&apos;adapter les exercices à ton univers.
          </p>
        </div>
      </div>

      {/* Display name */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Comment tu t&apos;appelles ?</label>
        <input
          type="text"
          value={persona.display_name}
          onChange={(e) => setPersona(p => ({ ...p, display_name: e.target.value }))}
          placeholder="Ton prénom (optionnel)"
          className="w-full px-4 py-3 rounded-xl border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/50"
          maxLength={30}
        />
      </div>

      {/* Age range */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Ta tranche d&apos;âge</label>
        <div className="grid grid-cols-2 gap-2">
          {AGE_RANGES.map((age) => (
            <button
              key={age.value}
              onClick={() => setPersona(p => ({ ...p, age_range: age.value }))}
              className={`text-left rounded-xl p-3 border-2 transition-all duration-200 flex items-center gap-2 text-sm ${
                persona.age_range === age.value
                  ? 'border-brand-orange bg-brand-orange-soft'
                  : 'border-transparent bg-card hover:border-brand-orange/30'
              }`}
            >
              <span>{age.emoji}</span>
              <span className="font-medium">{age.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Profession */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Ton métier ou ta situation</label>
        <input
          type="text"
          value={persona.profession}
          onChange={(e) => setPersona(p => ({ ...p, profession: e.target.value }))}
          placeholder="Ex: Responsable marketing, Étudiant, Enseignant..."
          className="w-full px-4 py-3 rounded-xl border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/50"
          maxLength={60}
        />
      </div>

      {/* Interests */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">
          Tes centres d&apos;intérêt <span className="text-muted-foreground font-normal">(max 5)</span>
        </label>

        {/* Selected interests */}
        {persona.interests.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {persona.interests.map((interest) => (
              <span
                key={interest}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-orange/10 text-brand-orange text-sm font-medium"
              >
                {interest}
                <button
                  onClick={() => removeInterest(interest)}
                  className="hover:bg-brand-orange/20 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Input */}
        {persona.interests.length < 5 && (
          <div className="flex gap-2 mb-2">
            <input
              ref={interestRef}
              type="text"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && interestInput.trim()) {
                  e.preventDefault()
                  addInterest(interestInput)
                }
              }}
              placeholder="Ajoute un centre d'intérêt..."
              className="flex-1 px-4 py-2 rounded-xl border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/50"
              maxLength={30}
            />
            <button
              onClick={() => addInterest(interestInput)}
              disabled={!interestInput.trim()}
              className="px-3 py-2 rounded-xl bg-brand-orange text-white disabled:opacity-40 transition-opacity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Suggestions */}
        {persona.interests.length < 5 && (
          <div className="flex flex-wrap gap-1.5">
            {INTEREST_SUGGESTIONS
              .filter(s => !persona.interests.includes(s))
              .slice(0, 12)
              .map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => addInterest(suggestion)}
                  className="px-2.5 py-1 rounded-full border text-xs text-muted-foreground hover:text-foreground hover:border-brand-orange/50 transition-colors"
                >
                  + {suggestion}
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}

// =====================
// STEP 2: Motivation
// =====================

function StepMotivation({
  persona,
  setPersona,
}: {
  persona: PersonaData
  setPersona: React.Dispatch<React.SetStateAction<PersonaData>>
}) {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3">
        <Mascot mood="encouraging" size="md" />
        <div>
          <h1 className="text-xl font-bold">Ton objectif 🎯</h1>
          <p className="text-sm text-muted-foreground">
            Comprendre ta motivation nous aide à proposer les bons exercices.
          </p>
        </div>
      </div>

      {/* Learning goal */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Pourquoi veux-tu apprendre ?</label>
        <div className="space-y-2">
          {GOALS.map((goal) => (
            <button
              key={goal.value}
              onClick={() => setPersona(p => ({ ...p, learning_goal: goal.value }))}
              className={`w-full text-left rounded-xl p-4 border-2 transition-all duration-200 flex items-center gap-3 ${
                persona.learning_goal === goal.value
                  ? 'border-brand-orange bg-brand-orange-soft scale-[1.02]'
                  : 'border-transparent bg-card hover:border-brand-orange/30 hover:scale-[1.01]'
              }`}
            >
              <span className="text-2xl">{goal.emoji}</span>
              <span className="font-medium text-sm">{goal.label}</span>
              {persona.learning_goal === goal.value && (
                <CheckCircle2 className="h-5 w-5 text-brand-orange ml-auto flex-shrink-0" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Goal detail */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">
          Décris en une phrase ton objectif concret
        </label>
        <textarea
          value={persona.goal_detail}
          onChange={(e) => setPersona(p => ({ ...p, goal_detail: e.target.value }))}
          placeholder={
            persona.learning_goal === 'professional'
              ? 'Ex: Automatiser mes tâches de reporting hebdomadaire'
              : persona.learning_goal === 'academic'
                ? "Ex: M'améliorer en maths pour le brevet"
                : 'Ex: Apprendre à utiliser ChatGPT au quotidien'
          }
          className="w-full px-4 py-3 rounded-xl border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/50 resize-none"
          rows={2}
          maxLength={150}
        />
        <p className="text-xs text-muted-foreground mt-1">
          {persona.goal_detail.length}/150 caractères
        </p>
      </div>

      {/* Preferred tone */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">
          Comment tu préfères qu&apos;on te parle ?
        </label>
        <div className="grid grid-cols-3 gap-2">
          {TONES.map((tone) => (
            <button
              key={tone.value}
              onClick={() => setPersona(p => ({ ...p, preferred_tone: tone.value }))}
              className={`text-center rounded-xl p-3 border-2 transition-all duration-200 ${
                persona.preferred_tone === tone.value
                  ? 'border-brand-orange bg-brand-orange-soft'
                  : 'border-transparent bg-card hover:border-brand-orange/30'
              }`}
            >
              <span className="text-xl block mb-1">{tone.emoji}</span>
              <span className="font-medium text-xs block">{tone.label}</span>
              <span className="text-[10px] text-muted-foreground block mt-0.5">{tone.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// =====================
// STEP 3: Diagnostic
// =====================

function StepDiagnostic({
  diagnostic,
  diagnosticStep,
  onSelect,
}: {
  diagnostic: DiagnosticData
  diagnosticStep: number
  onSelect: (questionId: string, value: string) => void
}) {
  const question = DIAGNOSTIC_QUESTIONS[diagnosticStep]
  if (!question) return null

  return (
    <div className="animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <Mascot mood="thinking" size="md" />
        <div>
          <h1 className="text-xl font-bold">Diagnostic rapide 🧠</h1>
          <p className="text-sm text-muted-foreground">
            Question {diagnosticStep + 1}/{DIAGNOSTIC_QUESTIONS.length}
          </p>
        </div>
      </div>

      <h2 className="text-lg font-bold mb-4 animate-fade-in" key={question.id}>
        {question.label}
      </h2>

      <div className="space-y-3 animate-slide-up">
        {question.options.map((option) => {
          const isSelected = diagnostic[question.id as keyof DiagnosticData] === option.value
          return (
            <button
              key={option.value}
              onClick={() => onSelect(question.id, option.value)}
              className={`w-full text-left rounded-2xl p-4 border-2 transition-all duration-200 flex items-center gap-3 ${
                isSelected
                  ? 'border-brand-orange bg-brand-orange-soft scale-[1.02]'
                  : 'border-transparent bg-card hover:border-brand-orange/30 hover:scale-[1.01]'
              }`}
            >
              <span className="text-2xl">{option.emoji}</span>
              <span className="font-medium text-sm flex-1">{option.label}</span>
              {isSelected && (
                <CheckCircle2 className="h-5 w-5 text-brand-orange flex-shrink-0" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// =====================
// STEP 4: Summary
// =====================

function StepSummary({
  persona,
  diagnostic,
}: {
  persona: PersonaData
  diagnostic: DiagnosticData
}) {
  const name = persona.display_name || 'Apprenant'
  const ageLabel = AGE_RANGES.find(a => a.value === persona.age_range)?.label || ''
  const goalLabel = GOALS.find(g => g.value === persona.learning_goal)?.label || ''
  const toneLabel = TONES.find(t => t.value === persona.preferred_tone)?.label || ''

  // Build a personalized summary message
  const buildSummaryMessage = (): string => {
    const parts: string[] = []

    if (persona.profession) {
      parts.push(`En tant que ${persona.profession.toLowerCase()}`)
    }

    if (persona.learning_goal === 'professional') {
      parts.push('tes exercices seront adaptés à ton contexte professionnel')
    } else if (persona.learning_goal === 'academic') {
      parts.push('on va rendre les exercices utiles pour tes études')
    } else if (persona.learning_goal === 'personal') {
      parts.push('on va personnaliser les exercices à ton quotidien')
    }

    if (persona.interests.length > 0) {
      parts.push(`avec des exemples liés à ${persona.interests.slice(0, 2).join(' et ')}`)
    }

    if (parts.length === 0) return 'On va adapter le parcours à ton rythme !'

    return parts.join(', ') + ' !'
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3">
        <Mascot mood="celebrating" size="md" />
        <div>
          <h1 className="text-xl font-bold">Ton profil est prêt ! ✨</h1>
          <p className="text-sm text-muted-foreground">
            Vérifie que tout est correct avant de commencer.
          </p>
        </div>
      </div>

      {/* Profile card */}
      <div className="rounded-2xl border bg-card p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-brand-orange to-brand-yellow flex items-center justify-center text-white font-bold text-lg">
            {name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="font-bold text-lg">{name}</h3>
            {ageLabel && (
              <p className="text-sm text-muted-foreground">{ageLabel}</p>
            )}
          </div>
        </div>

        {persona.profession && (
          <div className="flex items-start gap-2">
            <span className="text-sm">💼</span>
            <span className="text-sm">{persona.profession}</span>
          </div>
        )}

        {goalLabel && (
          <div className="flex items-start gap-2">
            <span className="text-sm">🎯</span>
            <span className="text-sm">{goalLabel}</span>
          </div>
        )}

        {persona.goal_detail && (
          <div className="flex items-start gap-2">
            <span className="text-sm">💬</span>
            <span className="text-sm italic text-muted-foreground">&ldquo;{persona.goal_detail}&rdquo;</span>
          </div>
        )}

        {persona.interests.length > 0 && (
          <div className="flex items-start gap-2">
            <span className="text-sm">❤️</span>
            <div className="flex flex-wrap gap-1.5">
              {persona.interests.map((interest) => (
                <span
                  key={interest}
                  className="px-2.5 py-0.5 rounded-full bg-brand-orange/10 text-brand-orange text-xs font-medium"
                >
                  {interest}
                </span>
              ))}
            </div>
          </div>
        )}

        {toneLabel && (
          <div className="flex items-start gap-2">
            <span className="text-sm">🗣️</span>
            <span className="text-sm">Ton {toneLabel.toLowerCase()}</span>
          </div>
        )}

        {diagnostic.experience && (
          <div className="flex items-start gap-2">
            <span className="text-sm">📊</span>
            <span className="text-sm">
              Niveau : {DIAGNOSTIC_QUESTIONS[0].options.find(o => o.value === diagnostic.experience)?.label || diagnostic.experience}
            </span>
          </div>
        )}
      </div>

      {/* Personalized message */}
      <div className="rounded-2xl border-2 border-dashed border-brand-orange/30 bg-brand-orange-soft p-4">
        <p className="text-sm font-medium text-center">
          {buildSummaryMessage()}
        </p>
      </div>
    </div>
  )
}
