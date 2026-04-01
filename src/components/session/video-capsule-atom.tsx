'use client'

import { useState, useEffect } from 'react'
import { Play, ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { LearningAtom, VideoCapsuleContent } from '@/types/database'

interface VideoCapsuleAtomProps {
  atom: LearningAtom
  onComplete: (response: Record<string, unknown>) => void
  isLoading?: boolean
}

function extractVideoInfo(url: string, startSeconds?: number): { embedUrl: string; platform: 'youtube' | 'vimeo' | 'unknown' } | null {
  if (!url) return null

  // YouTube patterns: youtu.be/ID, youtube.com/watch?v=ID, youtube.com/embed/ID
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  )
  if (ytMatch) {
    const id = ytMatch[1]
    const params = new URLSearchParams({
      ...(startSeconds ? { start: String(startSeconds) } : {}),
      rel: '0',
      modestbranding: '1',
    })
    return {
      embedUrl: `https://www.youtube.com/embed/${id}?${params.toString()}`,
      platform: 'youtube',
    }
  }

  // Vimeo patterns: vimeo.com/ID, player.vimeo.com/video/ID
  const vimeoMatch = url.match(/(?:vimeo\.com\/(?:video\/)?|player\.vimeo\.com\/video\/)(\d+)/)
  if (vimeoMatch) {
    const id = vimeoMatch[1]
    const params = new URLSearchParams({
      ...(startSeconds ? { '#t': `${startSeconds}s` } : {}),
      byline: '0',
      portrait: '0',
    })
    return {
      embedUrl: `https://player.vimeo.com/video/${id}?${params.toString()}`,
      platform: 'vimeo',
    }
  }

  return null
}

export function VideoCapsuleAtom({ atom, onComplete, isLoading }: VideoCapsuleAtomProps) {
  const content = atom.content as unknown as VideoCapsuleContent
  const [canContinue, setCanContinue] = useState(false)
  const [secondsWaited, setSecondsWaited] = useState(0)

  const videoInfo = extractVideoInfo(content.url, content.start_seconds)

  // Allow continuing after 5 seconds of the video being visible
  useEffect(() => {
    if (canContinue) return
    const interval = setInterval(() => {
      setSecondsWaited(prev => {
        const next = prev + 1
        if (next >= 5) {
          setCanContinue(true)
          clearInterval(interval)
        }
        return next
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [canContinue])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Play className="h-5 w-5 text-brand-blue" />
        <span className="text-sm font-semibold uppercase tracking-wide text-brand-blue">Vidéo</span>
        <span className="text-xs text-muted-foreground ml-auto">
          {Math.ceil(atom.duration_seconds / 60)} min
        </span>
      </div>

      <div className="bg-card rounded-2xl border overflow-hidden">
        {/* Title & description */}
        {(content.title || content.description) && (
          <div className="p-5 pb-0 space-y-1">
            {content.title && (
              <h3 className="font-semibold text-base leading-snug">{content.title}</h3>
            )}
            {content.description && (
              <p className="text-sm text-muted-foreground leading-relaxed">{content.description}</p>
            )}
          </div>
        )}

        {/* Video embed */}
        <div className="p-4">
          {videoInfo ? (
            <div className="relative w-full rounded-xl overflow-hidden bg-black" style={{ paddingBottom: '56.25%' }}>
              <iframe
                src={videoInfo.embedUrl}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                title={content.title || 'Vidéo pédagogique'}
              />
            </div>
          ) : (
            <div className="rounded-xl bg-muted/50 border border-dashed p-8 text-center text-sm text-muted-foreground">
              <Play className="h-8 w-8 mx-auto mb-2 opacity-40" />
              URL vidéo invalide. Seuls YouTube et Vimeo sont supportés.
            </div>
          )}
        </div>

        {/* Caption */}
        {content.caption && (
          <p className="px-5 pb-4 text-xs text-muted-foreground italic">{content.caption}</p>
        )}
      </div>

      <Button
        onClick={() => onComplete({ watched: true, url: content.url })}
        disabled={isLoading || !canContinue}
        className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-blue hover:bg-brand-blue/90 text-white disabled:opacity-40"
      >
        {isLoading ? (
          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Chargement...</>
        ) : !canContinue ? (
          `Regarder la vidéo... (${secondsWaited}/5s)`
        ) : (
          <>Continuer <ArrowRight className="h-4 w-4 ml-2" /></>
        )}
      </Button>
    </div>
  )
}
