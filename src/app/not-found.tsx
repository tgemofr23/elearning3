import Link from 'next/link'
import { Brain, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-6 p-6 text-center">
      <div
        className="w-20 h-20 rounded-2xl flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #f0e6ff 0%, #e1d5f5 100%)' }}
      >
        <Brain className="h-10 w-10 text-brand-purple" />
      </div>

      <div>
        <h1 className="text-2xl font-bold mb-2">Page introuvable</h1>
        <p className="text-muted-foreground max-w-xs mx-auto">
          Cette page n&apos;existe pas ou a été déplacée.
        </p>
      </div>

      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-2xl h-12 px-6 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90 text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au dashboard
      </Link>
    </div>
  )
}
