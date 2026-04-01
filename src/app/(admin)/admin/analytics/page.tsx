'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, BarChart3, PieChart, TrendingUp, AlertTriangle } from 'lucide-react'

interface StatsData {
  overview: {
    totalCompetencies: number
    totalAtoms: number
    totalLearners: number
    todaySessions: number
    activeLearners7d: number
    totalSessions: number
    totalAtomsCompleted: number
    avgScore: number
  }
  sessionsByMode: { sprint: number; practice: number }
  sessionsPerDay: Array<{ date: string; count: number }>
  scoreDistribution: Array<{ label: string; count: number }>
  topErrors: Array<{ type: string; count: number }>
}

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/stats')
      .then(r => r.json())
      .then(data => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleExportCSV = () => {
    if (!stats) return
    const rows = [
      ['Métrique', 'Valeur'],
      ['Compétences', stats.overview.totalCompetencies],
      ['Atomes', stats.overview.totalAtoms],
      ['Apprenants', stats.overview.totalLearners],
      ['Sessions totales', stats.overview.totalSessions],
      ['Actifs 7j', stats.overview.activeLearners7d],
      ['Atomes complétés', stats.overview.totalAtomsCompleted],
      ['Score moyen', stats.overview.avgScore],
      ['Sessions Sprint', stats.sessionsByMode.sprint],
      ['Sessions Practice', stats.sessionsByMode.practice],
      ['', ''],
      ['Date', 'Sessions'],
      ...stats.sessionsPerDay.map(d => [d.date, d.count]),
      ['', ''],
      ['Plage de score', 'Nombre'],
      ...stats.scoreDistribution.map(d => [d.label, d.count]),
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `analytics_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Analytique</h1>
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-64 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const maxSessions = Math.max(...(stats?.sessionsPerDay.map(d => d.count) || [1]), 1)
  const totalScores = stats?.scoreDistribution.reduce((sum, d) => sum + d.count, 0) || 1

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Analytique</h1>
        <Button onClick={handleExportCSV} variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Sessions per day (bar chart) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-brand-orange" />
              Sessions (7 derniers jours)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-40">
              {stats?.sessionsPerDay.map((d) => (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-medium text-muted-foreground">{d.count}</span>
                  <div
                    className="w-full rounded-t-md transition-all"
                    style={{
                      height: `${Math.max((d.count / maxSessions) * 100, 4)}%`,
                      background: 'linear-gradient(180deg, #ff7b03 0%, #ffc940 100%)',
                    }}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(d.date).toLocaleDateString('fr-FR', { weekday: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Sessions by mode */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PieChart className="h-4 w-4 text-brand-purple" />
              Répartition par mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">Sprint</span>
                  <span className="text-muted-foreground">{stats?.sessionsByMode.sprint || 0}</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${stats && stats.overview.totalSessions > 0 ? (stats.sessionsByMode.sprint / stats.overview.totalSessions) * 100 : 0}%`,
                      background: 'linear-gradient(90deg, #ff7b03, #ffc940)',
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">Practice</span>
                  <span className="text-muted-foreground">{stats?.sessionsByMode.practice || 0}</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${stats && stats.overview.totalSessions > 0 ? (stats.sessionsByMode.practice / stats.overview.totalSessions) * 100 : 0}%`,
                      background: 'linear-gradient(90deg, #b177ed, #7ab8f2)',
                    }}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground pt-2">
                Total : {stats?.overview.totalSessions || 0} sessions
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Score distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-brand-green" />
              Distribution des scores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats?.scoreDistribution.map((range) => {
                const pct = totalScores > 0 ? (range.count / totalScores) * 100 : 0
                const color = range.label.startsWith('81') ? '#69e094'
                  : range.label.startsWith('61') ? '#ffc940'
                  : range.label.startsWith('41') ? '#ff7b03'
                  : '#f47b6a'
                return (
                  <div key={range.label}>
                    <div className="flex justify-between text-xs mb-0.5">
                      <span className="font-medium">{range.label}</span>
                      <span className="text-muted-foreground">{range.count} ({Math.round(pct)}%)</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Top errors */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-brand-pink" />
              Erreurs fréquentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.topErrors && stats.topErrors.length > 0 ? (
              <div className="space-y-3">
                {stats.topErrors.map((err, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm">{err.type}</span>
                    <span className="text-sm font-semibold text-brand-pink bg-brand-pink-soft px-2 py-0.5 rounded-full">
                      {err.count}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Aucune erreur enregistrée pour le moment.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
