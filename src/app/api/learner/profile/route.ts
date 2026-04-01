import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { learnerModel } from '@/lib/learner'
import { fsrsService } from '@/lib/fsrs'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const courseId = request.nextUrl.searchParams.get('courseId')

    // Snapshot complet de l'apprenant
    const snapshot = await learnerModel.getSnapshot(user.id)

    if (!snapshot) {
      return NextResponse.json({ error: 'Profil non trouvé' }, { status: 404 })
    }

    // Stats FSRS — filtrées par cours si courseId fourni
    let reviewStats
    if (courseId) {
      const { data: subComps } = await supabase
        .from('competencies')
        .select('id')
        .eq('parent_id', courseId)
      const subCompIds = (subComps || []).map((c: { id: string }) => c.id)
      reviewStats = await fsrsService.getReviewStatsByCompetencies(user.id, subCompIds)
    } else {
      reviewStats = await fsrsService.getReviewStats(user.id)
    }

    // Filtrer overallMastery par cours si courseId fourni
    let overallMastery = snapshot.globalStats.overallMastery
    if (courseId && snapshot.competencyMasteries) {
      const { data: subComps } = await supabase
        .from('competencies')
        .select('id')
        .eq('parent_id', courseId)
      const subCompIds = new Set((subComps || []).map((c: { id: string }) => c.id))
      const courseComps = snapshot.competencyMasteries.filter(
        (c) => subCompIds.has(c.competencyId)
      )
      overallMastery = courseComps.length > 0
        ? Math.round(courseComps.reduce((sum, c) => sum + c.level, 0) / courseComps.length)
        : 0
    }

    // Check if onboarding is complete
    const retentionProfile = (snapshot.profile?.retention_profile as unknown as Record<string, unknown>) || {}
    const onboardingComplete = !!retentionProfile.diagnostic_answers

    return NextResponse.json({
      ...snapshot,
      globalStats: { ...snapshot.globalStats, overallMastery },
      reviewStats,
      onboardingComplete,
    })
  } catch (error) {
    console.error('Learner profile error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du profil' },
      { status: 500 }
    )
  }
}
