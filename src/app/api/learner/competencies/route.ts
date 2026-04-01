/**
 * API Compétences Apprenant - Arbre des compétences avec progression
 */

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

    // Récupérer les compétences (filtrées par cours si courseId fourni)
    let competenciesQuery = supabase
      .from('competencies')
      .select('*')

    if (courseId) {
      // Récupérer le cours (macro) + ses sous-compétences
      competenciesQuery = competenciesQuery.or(`id.eq.${courseId},parent_id.eq.${courseId}`)
    }

    const { data: competencies, error } = await competenciesQuery
      .order('level_in_tree', { ascending: true })
      .order('title', { ascending: true })

    if (error) throw error

    // Récupérer le profil pour les niveaux
    const profile = await learnerModel.getProfile(user.id)
    const levels = (profile?.current_competency_levels as Record<string, number>) || {}

    // Récupérer les cartes dues par compétence
    const dueCards = await fsrsService.getDueCards(user.id)
    const dueByCompetency: Record<string, number> = {}
    for (const card of dueCards) {
      dueByCompetency[card.competency_id] = (dueByCompetency[card.competency_id] || 0) + 1
    }

    // Nombre d'atomes par compétence
    const { data: atomCounts } = await supabase
      .from('learning_atoms')
      .select('competency_id')
      .eq('status', 'published')

    const atomsByCompetency: Record<string, number> = {}
    for (const atom of (atomCounts || [])) {
      const cid = (atom as { competency_id: string }).competency_id
      atomsByCompetency[cid] = (atomsByCompetency[cid] || 0) + 1
    }

    // Résultats récents par compétence
    const { data: recentResults } = await supabase
      .from('assessment_results')
      .select('competency_id, score')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100)

    const completedByCompetency: Record<string, number> = {}
    for (const r of (recentResults || [])) {
      const result = r as { competency_id: string; score: number }
      completedByCompetency[result.competency_id] = (completedByCompetency[result.competency_id] || 0) + 1
    }

    // Assembler les données enrichies
    const enriched = (competencies || []).map((comp) => {
      const c = comp as {
        id: string
        parent_id: string | null
        title: string
        description: string
        level_in_tree: string
        tags: string[]
      }
      const level = levels[c.id] || 0
      const completed = completedByCompetency[c.id] || 0

      return {
        id: c.id,
        parentId: c.parent_id,
        title: c.title,
        description: c.description,
        levelInTree: c.level_in_tree,
        tags: c.tags || [],
        mastery: level,
        dueCards: dueByCompetency[c.id] || 0,
        totalAtoms: atomsByCompetency[c.id] || 0,
        completedAtoms: completed,
        status: level >= 80 ? 'mastered' as const
          : level >= 40 ? 'in_progress' as const
          : completed > 0 ? 'started' as const
          : 'not_started' as const,
      }
    })

    return NextResponse.json({ competencies: enriched })
  } catch (error) {
    console.error('Learner competencies error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des compétences' },
      { status: 500 }
    )
  }
}
