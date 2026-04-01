'use client'

import { useEffect } from 'react'
import { Brain, RefreshCw } from 'lucide-react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Application error:', error)
  }, [error])

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-6 p-6 text-center bg-background">
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #ffe8e5 0%, #ffd4cf 100%)' }}
      >
        <Brain className="h-10 w-10 text-brand-pink" />
      </div>

      <div>
        <h1 className="text-2xl font-bold mb-2">Oups, quelque chose a planté</h1>
        <p className="text-muted-foreground max-w-xs mx-auto">
          Pas de panique ! Essaie de recharger la page.
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground mt-2">
            Code : {error.digest}
          </p>
        )}
      </div>

      <button
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-2xl h-12 px-6 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90 text-white"
      >
        <RefreshCw className="h-4 w-4" />
        Réessayer
      </button>
    </div>
  )
}
