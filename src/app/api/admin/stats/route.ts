import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  try {
    // Fetch all stats in parallel
    const [
      competenciesRes,
      atomsRes,
      learnersRes,
      todaySessionsRes,
      allSessionsRes,
      assessmentsRes,
      recentEventsRes,
    ] = await Promise.all([
      supabase.from('competencies').select('id', { count: 'exact', head: true }),
      supabase.from('learning_atoms').select('id', { count: 'exact', head: true }),
      supabase.from('learner_profiles').select('id', { count: 'exact', head: true }),
      supabase.from('learning_sessions').select('id', { count: 'exact', head: true })
        .gte('started_at', new Date().toISOString().split('T')[0]),
      supabase.from('learning_sessions').select('id, mode, atoms_completed, started_at, ended_at, user_id'),
      supabase.from('assessment_results').select('score, competency_id, error_type, created_at')
        .order('created_at', { ascending: false })
        .limit(500),
      supabase.from('learning_events').select('event_type, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
    ])

    // Calculate average mastery from assessments
    const assessments = assessmentsRes.data || []
    const avgScore = assessments.length > 0
      ? Math.round(assessments.reduce((sum, a) => sum + (a.score || 0), 0) / assessments.length)
      : 0

    // Error type distribution
    const errorTypes: Record<string, number> = {}
    assessments.forEach(a => {
      if (a.error_type) {
        errorTypes[a.error_type] = (errorTypes[a.error_type] || 0) + 1
      }
    })
    const topErrors = Object.entries(errorTypes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([type, count]) => ({ type, count }))

    // Sessions by mode
    const sessions = allSessionsRes.data || []
    const sprintSessions = sessions.filter(s => s.mode === 'sprint').length
    const practiceSessions = sessions.filter(s => s.mode === 'practice').length
    const totalAtoms = sessions.reduce((sum, s) => sum + (s.atoms_completed || 0), 0)

    // Active learners (last 7 days)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const activeLearners = new Set(
      sessions
        .filter(s => new Date(s.started_at) > weekAgo)
        .map(s => s.user_id)
    ).size

    // Sessions per day (last 7 days)
    const sessionsPerDay: Array<{ date: string; count: number }> = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const count = sessions.filter(s => s.started_at?.startsWith(dateStr)).length
      sessionsPerDay.push({ date: dateStr, count })
    }

    // Score distribution
    const scoreRanges = [
      { label: '0-20', min: 0, max: 20, count: 0 },
      { label: '21-40', min: 21, max: 40, count: 0 },
      { label: '41-60', min: 41, max: 60, count: 0 },
      { label: '61-80', min: 61, max: 80, count: 0 },
      { label: '81-100', min: 81, max: 100, count: 0 },
    ]
    assessments.forEach(a => {
      const range = scoreRanges.find(r => (a.score || 0) >= r.min && (a.score || 0) <= r.max)
      if (range) range.count++
    })

    return NextResponse.json({
      overview: {
        totalCompetencies: competenciesRes.count || 0,
        totalAtoms: atomsRes.count || 0,
        totalLearners: learnersRes.count || 0,
        todaySessions: todaySessionsRes.count || 0,
        activeLearners7d: activeLearners,
        totalSessions: sessions.length,
        totalAtomsCompleted: totalAtoms,
        avgScore,
      },
      sessionsByMode: {
        sprint: sprintSessions,
        practice: practiceSessions,
      },
      sessionsPerDay,
      scoreDistribution: scoreRanges,
      topErrors,
    })
  } catch (err) {
    console.error('Admin stats error:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
