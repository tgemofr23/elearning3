'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ImageIcon, ArrowRight, X, ZoomIn, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { LearningAtom, ImageCapsuleContent } from '@/types/database'

interface ImageCapsuleAtomProps {
  atom: LearningAtom
  onComplete: (response: Record<string, unknown>) => void
  isLoading?: boolean
}

export function ImageCapsuleAtom({ atom, onComplete, isLoading }: ImageCapsuleAtomProps) {
  const content = atom.content as unknown as ImageCapsuleContent
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [imageError, setImageError] = useState(false)

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <ImageIcon className="h-5 w-5 text-brand-green" />
          <span className="text-sm font-semibold uppercase tracking-wide text-brand-green">Image</span>
          <span className="text-xs text-muted-foreground ml-auto">
            {Math.ceil(atom.duration_seconds / 60)} min
          </span>
        </div>

        <div className="bg-card rounded-2xl border overflow-hidden">
          {/* Title */}
          {content.description && (
            <div className="p-5 pb-0">
              <p className="text-sm leading-relaxed text-muted-foreground">{content.description}</p>
            </div>
          )}

          {/* Image */}
          <div className="p-4">
            {imageError ? (
              <div className="rounded-xl bg-muted/50 border border-dashed p-8 text-center text-sm text-muted-foreground">
                <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-40" />
                Impossible de charger l&apos;image.
              </div>
            ) : (
              <div
                className="relative w-full rounded-xl overflow-hidden cursor-zoom-in group"
                onClick={() => setLightboxOpen(true)}
              >
                <div className="relative w-full" style={{ minHeight: '200px' }}>
                  <Image
                    src={content.image_url}
                    alt={content.alt_text || content.caption || 'Image pédagogique'}
                    width={800}
                    height={500}
                    className="w-full h-auto rounded-xl object-contain"
                    onError={() => setImageError(true)}
                    unoptimized
                  />
                </div>

                {/* Zoom hint overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-xl flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 text-white rounded-full p-2">
                    <ZoomIn className="h-5 w-5" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Caption */}
          {content.caption && (
            <p className="px-5 pb-4 text-xs text-center text-muted-foreground italic">
              {content.caption}
            </p>
          )}
        </div>

        <Button
          onClick={() => onComplete({ viewed: true, url: content.image_url })}
          disabled={isLoading}
          className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-green hover:bg-brand-green/90 text-white disabled:opacity-40"
        >
          {isLoading ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Chargement...</>
          ) : (
            <>Continuer <ArrowRight className="h-4 w-4 ml-2" /></>
          )}
        </Button>
      </div>

      {/* Lightbox */}
      {lightboxOpen && !imageError && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/40 rounded-full p-2"
            onClick={() => setLightboxOpen(false)}
            aria-label="Fermer"
          >
            <X className="h-6 w-6" />
          </button>

          <div
            className="max-w-4xl max-h-[90vh] w-full relative"
            onClick={e => e.stopPropagation()}
          >
            <Image
              src={content.image_url}
              alt={content.alt_text || content.caption || 'Image pédagogique'}
              width={1200}
              height={900}
              className="w-full h-auto max-h-[85vh] object-contain rounded-xl"
              unoptimized
            />
            {content.caption && (
              <p className="text-center text-white/70 text-sm mt-3 italic">{content.caption}</p>
            )}
          </div>
        </div>
      )}
    </>
  )
}
