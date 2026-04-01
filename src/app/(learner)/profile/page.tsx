'use client'

import { useEffect, useState } from 'react'
import {
  User, Flame, BookOpen, Clock, Trophy, TrendingUp, Calendar, LogOut,
  AlertTriangle, Heart, Pencil, Save, X, Plus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/shared/mascot'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { LearnerPersona, AgeRange, LearningGoal, PreferredTone } from '@/types/database'

interface ErrorAnalysis {
  competencyId: string
  competencyTitle: string
  topErrorType: string
  errorCount: number
}

interface ProfileData {
  profile: {
    user_id: string
    motivation_score: number
    avg_session_duration: number
    dominant_device: string
    preferred_formats: string[]
  }
  globalStats: {
    totalSessions: number
    totalAtomsCompleted: number
    avgSessionDuration: number
    currentStreak: number
    overallMastery: number
  }
  reviewStats: {
    totalCards: number
    dueNow: number
    learningCards: number
    reviewCards: number
  }
}

const AGE_LABELS: Record<AgeRange, string> = {
  child: 'Enfant (8-12)',
  teen: 'Ado (13-17)',
  young_adult: 'Jeune adulte (18-25)',
  adult: 'Adulte (26-55)',
  senior: 'Senior (56+)',
}

const GOAL_LABELS: Record<LearningGoal, string> = {
  professional: '💼 Professionnel',
  personal: '🏠 Personnel',
  academic: '🎓 Études',
  curiosity: '🔍 Curiosité',
}

const TONE_LABELS: Record<PreferredTone, string> = {
  casual: '😎 Décontracté',
  professional: '👔 Professionnel',
  academic: '📚 Académique',
}

export default function ProfilePage() {
  const router = useRouter()
  const [data, setData] = useState<ProfileData | null>(null)
  const [user, setUser] = useState<{ email: string; full_name: string } | null>(null)
  const [errorAnalysis, setErrorAnalysis] = useState<ErrorAnalysis[]>([])
  const [persona, setPersona] = useState<LearnerPersona>({})
  const [editingPersona, setEditingPersona] = useState(false)
  const [editPersona, setEditPersona] = useState<LearnerPersona>({})
  const [savingPersona, setSavingPersona] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const supabase = createClient()
        const { data: { user: authUser } } = await supabase.auth.getUser()
        if (authUser) {
          setUser({
            email: authUser.email || '',
            full_name: (authUser.user_metadata?.full_name as string) || 'Apprenant',
          })
        }

        const [profileRes, insightsRes, personaRes] = await Promise.all([
          fetch('/api/learner/profile'),
          fetch('/api/learner/insights'),
          fetch('/api/learner/persona'),
        ])
        if (profileRes.ok) {
          const profileData = await profileRes.json()
          setData(profileData)
        }
        if (insightsRes.ok) {
          const insightsData = await insightsRes.json()
          setErrorAnalysis(insightsData.errorAnalysis || [])
        }
        if (personaRes.ok) {
          const personaData = await personaRes.json()
          setPersona(personaData.persona || {})
        }
      } catch {
        // Silently fail
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleEditPersona = () => {
    setEditPersona({ ...persona })
    setEditingPersona(true)
  }

  const handleSavePersona = async () => {
    setSavingPersona(true)
    try {
      const res = await fetch('/api/learner/persona', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editPersona),
      })
      if (res.ok) {
        const { persona: updated } = await res.json()
        setPersona(updated)
        setEditingPersona(false)
      }
    } catch {
      // Silently fail
    } finally {
      setSavingPersona(false)
    }
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Mascot mood="thinking" size="lg" animate />
        <p className="text-muted-foreground text-sm">Chargement du profil...</p>
      </div>
    )
  }

  const stats = data?.globalStats
  const review = data?.reviewStats
  const displayName = persona.display_name || user?.full_name || 'Apprenant'

  return (
    <div className="px-4 py-6 pb-24 max-w-lg mx-auto space-y-6">
      {/* User card */}
      <div
        className="rounded-2xl p-5 text-center border"
        style={{ background: 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)' }}
      >
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-orange to-brand-yellow flex items-center justify-center mx-auto mb-3 text-white font-bold text-xl">
          {displayName.charAt(0).toUpperCase()}
        </div>
        <h2 className="text-lg font-bold">{displayName}</h2>
        <p className="text-sm text-muted-foreground">{user?.email}</p>
        {persona.profession && (
          <p className="text-sm text-brand-orange mt-1">{persona.profession}</p>
        )}
      </div>

      {/* Persona card */}
      <div className="rounded-2xl p-4 border bg-card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <User className="h-4 w-4 text-brand-orange" />
            Mon profil apprenant
          </h3>
          {!editingPersona ? (
            <button
              onClick={handleEditPersona}
              className="text-xs text-brand-orange hover:text-brand-orange/80 flex items-center gap-1"
            >
              <Pencil className="h-3 w-3" />
              Modifier
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setEditingPersona(false)}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                <X className="h-3 w-3" />
                Annuler
              </button>
              <button
                onClick={handleSavePersona}
                disabled={savingPersona}
                className="text-xs text-brand-green hover:text-brand-green/80 flex items-center gap-1 disabled:opacity-50"
              >
                <Save className="h-3 w-3" />
                {savingPersona ? 'Enregistrement...' : 'Sauvegarder'}
              </button>
            </div>
          )}
        </div>

        {editingPersona ? (
          <PersonaEditForm persona={editPersona} setPersona={setEditPersona} />
        ) : (
          <PersonaDisplay persona={persona} />
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          icon={Flame}
          label="Jours d'affilée"
          value={stats?.currentStreak || 0}
          gradient="linear-gradient(135deg, #ffe8e5 0%, #ffd4cf 100%)"
          color="#f47b6a"
        />
        <StatCard
          icon={BookOpen}
          label="Atomes finis"
          value={stats?.totalAtomsCompleted || 0}
          gradient="linear-gradient(135deg, #e3f0ff 0%, #c7dff7 100%)"
          color="#7ab8f2"
        />
        <StatCard
          icon={Calendar}
          label="Sessions"
          value={stats?.totalSessions || 0}
          gradient="linear-gradient(135deg, #f0e6ff 0%, #e1d5f5 100%)"
          color="#b177ed"
        />
        <StatCard
          icon={Trophy}
          label="Maîtrise"
          value={`${stats?.overallMastery || 0}%`}
          gradient="linear-gradient(135deg, #e0f9ea 0%, #c5f0d5 100%)"
          color="#69e094"
        />
      </div>

      {/* FSRS review stats */}
      {review && review.totalCards > 0 && (
        <div className="rounded-2xl p-4 border bg-card">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-purple" />
            Révision espacée
          </h3>
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center rounded-xl p-3 bg-muted/50">
              <p className="text-lg font-bold text-brand-orange">{review.dueNow}</p>
              <p className="text-[10px] text-muted-foreground">À réviser</p>
            </div>
            <div className="text-center rounded-xl p-3 bg-muted/50">
              <p className="text-lg font-bold text-brand-blue">{review.learningCards}</p>
              <p className="text-[10px] text-muted-foreground">En cours</p>
            </div>
            <div className="text-center rounded-xl p-3 bg-muted/50">
              <p className="text-lg font-bold text-brand-green">{review.reviewCards}</p>
              <p className="text-[10px] text-muted-foreground">Acquises</p>
            </div>
          </div>
        </div>
      )}

      {/* Session duration */}
      {stats && stats.avgSessionDuration > 0 && (
        <div className="rounded-2xl p-4 border bg-card">
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <Clock className="h-4 w-4 text-brand-blue" />
            Temps d&apos;apprentissage
          </h3>
          <p className="text-sm text-muted-foreground">
            Durée moyenne de session : <span className="font-medium text-foreground">{Math.round(stats.avgSessionDuration / 60)} min</span>
          </p>
        </div>
      )}

      {/* Error Analysis */}
      {errorAnalysis.length > 0 && (
        <div className="rounded-2xl p-4 border bg-card">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Analyse de tes erreurs
          </h3>
          <div className="rounded-xl p-3 bg-amber-50/50 border border-amber-100 mb-3">
            <p className="text-xs text-amber-700 flex items-start gap-1.5">
              <Heart className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
              L&apos;erreur est normale et fait partie de l&apos;apprentissage. Ces données t&apos;aident à cibler tes efforts.
            </p>
          </div>
          <div className="space-y-2.5">
            {errorAnalysis.map((ea) => (
              <div key={ea.competencyId} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{ea.competencyTitle}</p>
                  <p className="text-xs text-muted-foreground">
                    Erreur fréquente : <span className="font-medium">{ea.topErrorType}</span>
                  </p>
                </div>
                <span className="text-xs text-amber-600 font-semibold bg-amber-50 rounded-full px-2 py-0.5">
                  {ea.errorCount}x
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Logout */}
      <Button
        variant="outline"
        onClick={handleLogout}
        className="w-full rounded-2xl h-12 text-sm font-medium text-muted-foreground"
      >
        <LogOut className="h-4 w-4 mr-2" />
        Se déconnecter
      </Button>
    </div>
  )
}

// --- Persona Display ---

function PersonaDisplay({ persona }: { persona: LearnerPersona }) {
  const hasData = persona.display_name || persona.age_range || persona.profession ||
    persona.learning_goal || (persona.interests && persona.interests.length > 0)

  if (!hasData) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        Aucun profil renseigné. Clique sur &ldquo;Modifier&rdquo; pour personnaliser tes exercices.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {persona.age_range && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground w-24 flex-shrink-0">Âge :</span>
          <span>{AGE_LABELS[persona.age_range]}</span>
        </div>
      )}
      {persona.profession && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground w-24 flex-shrink-0">Métier :</span>
          <span>{persona.profession}</span>
        </div>
      )}
      {persona.learning_goal && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground w-24 flex-shrink-0">Objectif :</span>
          <span>{GOAL_LABELS[persona.learning_goal]}</span>
        </div>
      )}
      {persona.goal_detail && (
        <div className="flex items-start gap-2 text-sm">
          <span className="text-muted-foreground w-24 flex-shrink-0">Détail :</span>
          <span className="italic text-muted-foreground">&ldquo;{persona.goal_detail}&rdquo;</span>
        </div>
      )}
      {persona.interests && persona.interests.length > 0 && (
        <div className="flex items-start gap-2 text-sm">
          <span className="text-muted-foreground w-24 flex-shrink-0">Intérêts :</span>
          <div className="flex flex-wrap gap-1">
            {persona.interests.map(i => (
              <span key={i} className="px-2 py-0.5 rounded-full bg-brand-orange/10 text-brand-orange text-xs">
                {i}
              </span>
            ))}
          </div>
        </div>
      )}
      {persona.preferred_tone && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground w-24 flex-shrink-0">Ton :</span>
          <span>{TONE_LABELS[persona.preferred_tone]}</span>
        </div>
      )}
    </div>
  )
}

// --- Persona Edit Form ---

function PersonaEditForm({
  persona,
  setPersona,
}: {
  persona: LearnerPersona
  setPersona: React.Dispatch<React.SetStateAction<LearnerPersona>>
}) {
  const [interestInput, setInterestInput] = useState('')

  const addInterest = () => {
    const trimmed = interestInput.trim()
    if (trimmed && (!persona.interests || persona.interests.length < 5) && !persona.interests?.includes(trimmed)) {
      setPersona(p => ({ ...p, interests: [...(p.interests || []), trimmed] }))
      setInterestInput('')
    }
  }

  const removeInterest = (interest: string) => {
    setPersona(p => ({ ...p, interests: (p.interests || []).filter(i => i !== interest) }))
  }

  return (
    <div className="space-y-4">
      {/* Name */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Prénom</label>
        <input
          type="text"
          value={persona.display_name || ''}
          onChange={(e) => setPersona(p => ({ ...p, display_name: e.target.value }))}
          placeholder="Ton prénom"
          className="w-full px-3 py-2 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/50"
          maxLength={30}
        />
      </div>

      {/* Age */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Tranche d&apos;âge</label>
        <div className="flex flex-wrap gap-1.5">
          {(Object.entries(AGE_LABELS) as [AgeRange, string][]).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setPersona(p => ({ ...p, age_range: value }))}
              className={`px-2.5 py-1 rounded-full text-xs transition-colors ${
                persona.age_range === value
                  ? 'bg-brand-orange text-white'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Profession */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Métier / Situation</label>
        <input
          type="text"
          value={persona.profession || ''}
          onChange={(e) => setPersona(p => ({ ...p, profession: e.target.value }))}
          placeholder="Ex: Responsable marketing, Étudiant..."
          className="w-full px-3 py-2 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/50"
          maxLength={60}
        />
      </div>

      {/* Goal */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Objectif</label>
        <div className="flex flex-wrap gap-1.5">
          {(Object.entries(GOAL_LABELS) as [LearningGoal, string][]).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setPersona(p => ({ ...p, learning_goal: value }))}
              className={`px-2.5 py-1 rounded-full text-xs transition-colors ${
                persona.learning_goal === value
                  ? 'bg-brand-orange text-white'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Goal detail */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Détail de ton objectif</label>
        <textarea
          value={persona.goal_detail || ''}
          onChange={(e) => setPersona(p => ({ ...p, goal_detail: e.target.value }))}
          placeholder="Ex: Automatiser mes tâches de reporting"
          className="w-full px-3 py-2 rounded-xl border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/50 resize-none"
          rows={2}
          maxLength={150}
        />
      </div>

      {/* Interests */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">
          Centres d&apos;intérêt (max 5)
        </label>
        {persona.interests && persona.interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {persona.interests.map(interest => (
              <span
                key={interest}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-orange/10 text-brand-orange text-xs"
              >
                {interest}
                <button onClick={() => removeInterest(interest)} className="hover:bg-brand-orange/20 rounded-full p-0.5">
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}
        {(!persona.interests || persona.interests.length < 5) && (
          <div className="flex gap-2">
            <input
              type="text"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addInterest() } }}
              placeholder="Ajouter..."
              className="flex-1 px-3 py-1.5 rounded-xl border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange/50"
              maxLength={30}
            />
            <button
              onClick={addInterest}
              disabled={!interestInput.trim()}
              className="px-2 py-1.5 rounded-xl bg-brand-orange text-white disabled:opacity-40 text-xs"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {/* Tone */}
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Ton préféré</label>
        <div className="flex flex-wrap gap-1.5">
          {(Object.entries(TONE_LABELS) as [PreferredTone, string][]).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setPersona(p => ({ ...p, preferred_tone: value }))}
              className={`px-2.5 py-1 rounded-full text-xs transition-colors ${
                persona.preferred_tone === value
                  ? 'bg-brand-orange text-white'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// --- Stat Card ---

function StatCard({
  icon: Icon,
  label,
  value,
  gradient,
  color,
}: {
  icon: React.ElementType
  label: string
  value: number | string
  gradient: string
  color: string
}) {
  return (
    <div className="rounded-2xl p-4 text-center" style={{ background: gradient }}>
      <Icon className="h-5 w-5 mx-auto mb-1" style={{ color }} />
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}
