'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Brain, FileText, Users, BarChart3, Zap, Target, TrendingUp, Calendar } from 'lucide-react'
import Link from 'next/link'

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
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/stats')
      .then(r => r.json())
      .then(data => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const o = stats?.overview

  const cards = [
    { title: 'Compétences', value: o?.totalCompetencies ?? '–', icon: Brain, href: '/admin/competencies', color: 'text-brand-purple' },
    { title: 'Atomes', value: o?.totalAtoms ?? '–', icon: FileText, href: '/admin/content', color: 'text-brand-orange' },
    { title: 'Apprenants', value: o?.totalLearners ?? '–', icon: Users, href: '/admin/learners', color: 'text-brand-blue' },
    { title: "Sessions aujourd'hui", value: o?.todaySessions ?? '–', icon: Calendar, href: '/admin/analytics', color: 'text-brand-green' },
    { title: 'Actifs (7j)', value: o?.activeLearners7d ?? '–', icon: TrendingUp, color: 'text-brand-pink' },
    { title: 'Total sessions', value: o?.totalSessions ?? '–', icon: BarChart3, href: '/admin/analytics', color: 'text-brand-yellow' },
    { title: 'Atomes complétés', value: o?.totalAtomsCompleted ?? '–', icon: Zap, color: 'text-brand-orange' },
    { title: 'Score moyen', value: o?.avgScore != null ? `${o.avgScore}%` : '–', icon: Target, color: 'text-brand-green' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Tableau de bord</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Inner = (
            <Card className={`hover:bg-accent transition-colors ${loading ? 'animate-pulse' : ''}`}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loading ? '...' : card.value}</div>
              </CardContent>
            </Card>
          )

          return card.href ? (
            <Link key={card.title} href={card.href}>{Inner}</Link>
          ) : (
            <div key={card.title}>{Inner}</div>
          )
        })}
      </div>
    </div>
  )
}
