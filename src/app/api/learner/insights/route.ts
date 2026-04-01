import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { learnerModel } from '@/lib/learner'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const courseId = request.nextUrl.searchParams.get('courseId')

    // Get profile & competencies
    const profile = await learnerModel.getProfile(user.id)
    if (!profile) {
      return NextResponse.json({ blockers: [], strengths: [], recommendations: [] })
    }

    const levels = (profile.current_competency_levels || {}) as Record<string, number>
    const errors = (profile.error_patterns || {}) as Record<string, string[]>

    // Si courseId fourni, filtrer aux sous-compétences du cours
    let allowedCompetencyIds: Set<string> | null = null
    if (courseId) {
      const { data: subComps } = await supabase
        .from('competencies')
        .select('id')
        .eq('parent_id', courseId)
      allowedCompetencyIds = new Set((subComps || []).map((c: { id: string }) => c.id))
    }

    // Get competency titles (filtered by course if applicable)
    const competencyIds = Object.keys(levels).filter(
      id => !allowedCompetencyIds || allowedCompetencyIds.has(id)
    )
    let competencyMap: Record<string, string> = {}
    if (competencyIds.length > 0) {
      const { data: competencies } = await supabase
        .from('competencies')
        .select('id, title')
        .in('id', competencyIds)
      if (competencies) {
        competencyMap = Object.fromEntries(
          (competencies as Array<{ id: string; title: string }>).map(c => [c.id, c.title])
        )
      }
    }

    // Blockers: competencies < 30% + recurring errors
    const filteredLevels = Object.entries(levels)
      .filter(([id]) => !allowedCompetencyIds || allowedCompetencyIds.has(id))
    const blockers = filteredLevels
      .filter(([, level]) => level < 30)
      .map(([id, level]) => ({
        competencyId: id,
        competencyTitle: competencyMap[id] || 'Compétence inconnue',
        level,
        errors: errors[id] || [],
      }))
      .sort((a, b) => a.level - b.level)
      .slice(0, 3)

    // Strengths: competencies >= 70%
    const strengths = filteredLevels
      .filter(([, level]) => level >= 70)
      .map(([id, level]) => ({
        competencyId: id,
        competencyTitle: competencyMap[id] || 'Compétence inconnue',
        level,
      }))
      .sort((a, b) => b.level - a.level)
      .slice(0, 3)

    // Recommendations: what would help most
    const inProgress = filteredLevels
      .filter(([, level]) => level >= 30 && level < 70)
      .sort((a, b) => b[1] - a[1]) // closest to mastery first
      .slice(0, 3)

    const recommendations = inProgress.map(([id, level]) => ({
      competencyId: id,
      competencyTitle: competencyMap[id] || 'Compétence inconnue',
      level,
      action: level >= 50
        ? 'Encore quelques exercices pour maîtriser ce sujet'
        : 'Continue de pratiquer, tu progresses !',
    }))

    // Error analysis for profile page
    const errorAnalysis = Object.entries(errors)
      .filter(([id, errs]) => errs.length >= 2 && (!allowedCompetencyIds || allowedCompetencyIds.has(id)))
      .map(([id, errs]) => {
        const counts: Record<string, number> = {}
        errs.forEach(e => { counts[e] = (counts[e] || 0) + 1 })
        const topError = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
        return {
          competencyId: id,
          competencyTitle: competencyMap[id] || 'Compétence inconnue',
          topErrorType: topError?.[0] || 'unknown',
          errorCount: topError?.[1] || 0,
        }
      })
      .sort((a, b) => b.errorCount - a.errorCount)
      .slice(0, 5)

    return NextResponse.json({
      blockers,
      strengths,
      recommendations,
      errorAnalysis,
    })
  } catch (error) {
    console.error('Insights error:', error)
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
