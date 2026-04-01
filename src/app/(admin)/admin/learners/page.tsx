'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, TrendingUp, Flame, Target, Search, ChevronDown, ChevronUp } from 'lucide-react'

interface LearnerData {
  userId: string
  motivationScore: number | null
  avgSessionDuration: number | null
  dominantDevice: string | null
  totalSessions: number
  totalAssessments: number
  avgScore: number
  currentStreak: number
  longestStreak: number
  competencyLevels: Record<string, number>
  lastActive: string
}

type SortKey = 'lastActive' | 'totalSessions' | 'avgScore' | 'currentStreak'

export default function AdminLearnersPage() {
  const [learners, setLearners] = useState<LearnerData[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('lastActive')
  const [sortAsc, setSortAsc] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/admin/learners')
      .then(r => r.json())
      .then(data => setLearners(data.learners || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(false)
    }
  }

  const sorted = [...learners].sort((a, b) => {
    let cmp = 0
    switch (sortKey) {
      case 'lastActive':
        cmp = new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime()
        break
      case 'totalSessions':
        cmp = b.totalSessions - a.totalSessions
        break
      case 'avgScore':
        cmp = b.avgScore - a.avgScore
        break
      case 'currentStreak':
        cmp = b.currentStreak - a.currentStreak
        break
    }
    return sortAsc ? -cmp : cmp
  })

  const filtered = sorted.filter(l =>
    l.userId.toLowerCase().includes(search.toLowerCase())
  )

  const totalActive = learners.filter(l => {
    const d = new Date(l.lastActive)
    const now = new Date()
    return now.getTime() - d.getTime() < 7 * 24 * 60 * 60 * 1000
  }).length

  const globalAvgScore = learners.length > 0
    ? Math.round(learners.reduce((s, l) => s + l.avgScore, 0) / learners.length)
    : 0

  const avgStreak = learners.length > 0
    ? Math.round(learners.reduce((s, l) => s + l.currentStreak, 0) / learners.length * 10) / 10
    : 0

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Apprenants</h1>
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
        <div className="h-96 rounded-xl bg-muted animate-pulse" />
      </div>
    )
  }

  const SortIcon = ({ field }: { field: SortKey }) => {
    if (sortKey !== field) return null
    return sortAsc
      ? <ChevronUp className="h-3 w-3 inline ml-1" />
      : <ChevronDown className="h-3 w-3 inline ml-1" />
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Apprenants</h1>

      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total apprenants</CardTitle>
            <Users className="h-4 w-4 text-brand-blue" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{learners.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Actifs (7j)</CardTitle>
            <TrendingUp className="h-4 w-4 text-brand-green" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalActive}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Score moyen</CardTitle>
            <Target className="h-4 w-4 text-brand-orange" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{globalAvgScore}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Streak moyen</CardTitle>
            <Flame className="h-4 w-4 text-brand-pink" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgStreak}j</div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Rechercher par ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 h-10 rounded-xl border border-input bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Apprenant</th>
                  <th
                    className="text-right p-3 font-medium cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('totalSessions')}
                  >
                    Sessions<SortIcon field="totalSessions" />
                  </th>
                  <th
                    className="text-right p-3 font-medium cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('avgScore')}
                  >
                    Score moy.<SortIcon field="avgScore" />
                  </th>
                  <th
                    className="text-right p-3 font-medium cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('currentStreak')}
                  >
                    Streak<SortIcon field="currentStreak" />
                  </th>
                  <th
                    className="text-right p-3 font-medium cursor-pointer hover:text-foreground select-none"
                    onClick={() => handleSort('lastActive')}
                  >
                    Dernière activité<SortIcon field="lastActive" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      {learners.length === 0
                        ? 'Aucun apprenant inscrit pour le moment.'
                        : 'Aucun résultat pour cette recherche.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map(learner => (
                    <tr key={learner.userId} className="group">
                      <td colSpan={5} className="p-0">
                        {/* Main row */}
                        <button
                          onClick={() => setExpandedId(expandedId === learner.userId ? null : learner.userId)}
                          className="w-full flex items-center hover:bg-accent/50 transition-colors cursor-pointer"
                        >
                          <span className="flex-1 text-left p-3">
                            <span className="font-mono text-xs text-muted-foreground">
                              {learner.userId.slice(0, 8)}…
                            </span>
                            {learner.dominantDevice && (
                              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                                {learner.dominantDevice}
                              </span>
                            )}
                          </span>
                          <span className="text-right p-3 w-24 tabular-nums">{learner.totalSessions}</span>
                          <span className="text-right p-3 w-28 tabular-nums">
                            {learner.avgScore > 0 ? (
                              <span className={
                                learner.avgScore >= 80 ? 'text-brand-green font-medium' :
                                learner.avgScore >= 60 ? 'text-brand-yellow font-medium' :
                                'text-brand-pink font-medium'
                              }>
                                {learner.avgScore}%
                              </span>
                            ) : (
                              <span className="text-muted-foreground">–</span>
                            )}
                          </span>
                          <span className="text-right p-3 w-20 tabular-nums">
                            {learner.currentStreak > 0 ? (
                              <span className="inline-flex items-center gap-1">
                                <Flame className="h-3 w-3 text-brand-orange" />
                                {learner.currentStreak}j
                              </span>
                            ) : (
                              <span className="text-muted-foreground">–</span>
                            )}
                          </span>
                          <span className="text-right p-3 w-36 text-muted-foreground">
                            {new Date(learner.lastActive).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </button>

                        {/* Expanded details */}
                        {expandedId === learner.userId && (
                          <div className="px-4 pb-4 pt-1 border-t bg-muted/30 animate-fade-in">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                              <div>
                                <span className="text-muted-foreground">Évaluations</span>
                                <p className="font-semibold text-sm">{learner.totalAssessments}</p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Plus long streak</span>
                                <p className="font-semibold text-sm">{learner.longestStreak}j</p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Motivation</span>
                                <p className="font-semibold text-sm">
                                  {learner.motivationScore != null ? `${learner.motivationScore}/10` : '–'}
                                </p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Durée moy. session</span>
                                <p className="font-semibold text-sm">
                                  {learner.avgSessionDuration != null
                                    ? `${Math.round(learner.avgSessionDuration / 60)}min`
                                    : '–'}
                                </p>
                              </div>
                            </div>

                            {/* Competency levels */}
                            {Object.keys(learner.competencyLevels).length > 0 && (
                              <div className="mt-3">
                                <span className="text-xs text-muted-foreground block mb-2">Compétences</span>
                                <div className="flex flex-wrap gap-2">
                                  {Object.entries(learner.competencyLevels).map(([compId, level]) => (
                                    <span
                                      key={compId}
                                      className="text-[10px] px-2 py-1 rounded-full font-medium"
                                      style={{
                                        background: level >= 80 ? '#e8faf0' : level >= 50 ? '#fff8e1' : '#ffeae8',
                                        color: level >= 80 ? '#2d8a56' : level >= 50 ? '#b8860b' : '#c0392b',
                                      }}
                                    >
                                      {compId.slice(0, 6)}… {level}%
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        {filtered.length} apprenant{filtered.length !== 1 ? 's' : ''} affiché{filtered.length !== 1 ? 's' : ''}
      </p>
    </div>
  )
}
