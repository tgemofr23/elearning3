/**
 * API Engagement - Streaks, XP, défis, achievements
 */

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { engagementService } from '@/lib/engagement'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    const [streak, totalXP, challenge, achievements] = await Promise.all([
      engagementService.getStreak(user.id),
      engagementService.getTotalXP(user.id),
      engagementService.getWeeklyChallenge(user.id),
      engagementService.getAchievements(user.id),
    ])

    return NextResponse.json({
      streak,
      totalXP,
      challenge,
      achievements,
    })
  } catch (error) {
    console.error('Engagement error:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données d\'engagement' },
      { status: 500 }
    )
  }
}
