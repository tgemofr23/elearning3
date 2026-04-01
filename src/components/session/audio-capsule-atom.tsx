'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Headphones, Play, Pause, ArrowRight, ChevronDown, ChevronUp, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { LearningAtom, AudioCapsuleContent } from '@/types/database'

interface AudioCapsuleAtomProps {
  atom: LearningAtom
  onComplete: (response: Record<string, unknown>) => void
  isLoading?: boolean
}

export function AudioCapsuleAtom({ atom, onComplete, isLoading }: AudioCapsuleAtomProps) {
  const content = atom.content as unknown as AudioCapsuleContent
  const audioRef = useRef<HTMLAudioElement>(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [listened50Percent, setListened50Percent] = useState(false)
  const [showTranscript, setShowTranscript] = useState(false)
  const [audioError, setAudioError] = useState(false)

  const canContinue = listened50Percent

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
  }, [isPlaying])

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioRef.current) return
    const time = Number(e.target.value)
    audioRef.current.currentTime = time
    setCurrentTime(time)
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime)
      if (audio.duration && audio.currentTime >= audio.duration * 0.5) {
        setListened50Percent(true)
      }
    }
    const onLoadedMetadata = () => setDuration(audio.duration || 0)
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onEnded = () => {
      setIsPlaying(false)
      setListened50Percent(true)
    }
    const onError = () => setAudioError(true)

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
    }
  }, [])

  const formatTime = (s: number) => {
    if (!isFinite(s)) return '0:00'
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Headphones className="h-5 w-5 text-brand-purple" />
        <span className="text-sm font-semibold uppercase tracking-wide text-brand-purple">Audio</span>
        <span className="text-xs text-muted-foreground ml-auto">
          {Math.ceil(atom.duration_seconds / 60)} min
        </span>
      </div>

      <div className="bg-card rounded-2xl border p-5 space-y-4">
        {/* Title & description */}
        {(content.title || content.description) && (
          <div className="space-y-1">
            {content.title && (
              <h3 className="font-semibold text-base leading-snug">{content.title}</h3>
            )}
            {content.description && (
              <p className="text-sm text-muted-foreground leading-relaxed">{content.description}</p>
            )}
          </div>
        )}

        {/* Audio player */}
        {audioError ? (
          <div className="rounded-xl bg-muted/50 border border-dashed p-6 text-center text-sm text-muted-foreground">
            <Headphones className="h-8 w-8 mx-auto mb-2 opacity-40" />
            Impossible de charger le fichier audio.
          </div>
        ) : (
          <div className="rounded-xl p-4 space-y-3" style={{ background: 'linear-gradient(135deg, #f0e6ff 0%, #e1d5f5 100%)' }}>
            {/* Hidden audio element */}
            <audio ref={audioRef} src={content.audio_url} preload="metadata" />

            {/* Play/Pause + progress */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="w-11 h-11 rounded-full bg-brand-purple flex items-center justify-center flex-shrink-0 shadow-sm hover:bg-brand-purple/90 transition-colors"
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
              >
                {isPlaying
                  ? <Pause className="h-5 w-5 text-white fill-white" />
                  : <Play className="h-5 w-5 text-white fill-white ml-0.5" />
                }
              </button>

              <div className="flex-1 space-y-1">
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  step={0.5}
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-2 rounded-full cursor-pointer accent-brand-purple"
                  style={{
                    background: `linear-gradient(to right, #7c3aed ${progress}%, #d8b4fe ${progress}%)`
                  }}
                />
                <div className="flex justify-between text-xs text-brand-purple/70 font-mono">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>
            </div>

            {!canContinue && (
              <p className="text-xs text-brand-purple/60 text-center">
                Écoute au moins 50% pour continuer
              </p>
            )}
          </div>
        )}

        {/* Transcript (collapsible) */}
        {content.transcript && (
          <div className="border rounded-xl overflow-hidden">
            <button
              onClick={() => setShowTranscript(v => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium hover:bg-muted/50 transition-colors"
            >
              <span>Transcription</span>
              {showTranscript
                ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
                : <ChevronDown className="h-4 w-4 text-muted-foreground" />
              }
            </button>
            {showTranscript && (
              <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed border-t bg-muted/20 pt-3">
                {content.transcript}
              </div>
            )}
          </div>
        )}
      </div>

      <Button
        onClick={() => onComplete({ listened: true, percent: Math.round(progress), url: content.audio_url })}
        disabled={isLoading || (!canContinue && !audioError)}
        className={cn(
          'w-full rounded-2xl h-12 text-base font-semibold disabled:opacity-40',
          'bg-brand-purple hover:bg-brand-purple/90 text-white'
        )}
      >
        {isLoading ? (
          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Chargement...</>
        ) : !canContinue && !audioError ? (
          'Écoute l\'audio pour continuer...'
        ) : (
          <>Continuer <ArrowRight className="h-4 w-4 ml-2" /></>
        )}
      </Button>
    </div>
  )
}
