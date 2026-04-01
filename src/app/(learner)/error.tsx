'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Mascot } from '@/components/shared/mascot'

export default function LearnerError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Learner page error:', error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 px-4">
      <Mascot mood="encouraging" size="xl" />
      <div className="text-center">
        <h2 className="text-xl font-bold mb-2">Oups, quelque chose a planté</h2>
        <p className="text-sm text-muted-foreground max-w-xs">
          Pas de panique, ça arrive ! Essaie de recharger la page.
        </p>
      </div>
      <Button
        onClick={reset}
        className="rounded-2xl h-12 px-8 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90"
      >
        Réessayer
      </Button>
    </div>
  )
}
