'use client'

import { cn } from '@/lib/utils'

type MascotMood = 'happy' | 'thinking' | 'celebrating' | 'encouraging' | 'neutral'

interface MascotProps {
  mood?: MascotMood
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  animate?: boolean
}

const sizeMap = {
  sm: 'w-10 h-10',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-32 h-32',
}

// Couleur du corps selon l'humeur
const moodColors: Record<MascotMood, { body: string; cheeks: string }> = {
  happy: { body: '#ff7b03', cheeks: '#ffb74d' },
  thinking: { body: '#b177ed', cheeks: '#d4b8f0' },
  celebrating: { body: '#69e094', cheeks: '#a5f0c0' },
  encouraging: { body: '#7ab8f2', cheeks: '#b3d9f7' },
  neutral: { body: '#ffc940', cheeks: '#ffe082' },
}

// Yeux selon l'humeur
const moodEyes: Record<MascotMood, React.ReactNode> = {
  happy: (
    <>
      {/* Yeux joyeux (arrondis) */}
      <ellipse cx="38" cy="42" rx="5" ry="5.5" fill="#1a1a2e" />
      <ellipse cx="62" cy="42" rx="5" ry="5.5" fill="#1a1a2e" />
      <circle cx="36" cy="40" r="1.5" fill="white" />
      <circle cx="60" cy="40" r="1.5" fill="white" />
    </>
  ),
  thinking: (
    <>
      {/* Yeux pensifs (regard vers le haut) */}
      <ellipse cx="38" cy="40" rx="5" ry="5.5" fill="#1a1a2e" />
      <ellipse cx="62" cy="40" rx="5" ry="5.5" fill="#1a1a2e" />
      <circle cx="37" cy="38" r="1.5" fill="white" />
      <circle cx="61" cy="38" r="1.5" fill="white" />
    </>
  ),
  celebrating: (
    <>
      {/* Yeux fermés de joie */}
      <path d="M33 42 C36 38, 40 38, 43 42" stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M57 42 C60 38, 64 38, 67 42" stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </>
  ),
  encouraging: (
    <>
      {/* Un oeil ouvert, un clin d'oeil */}
      <ellipse cx="38" cy="42" rx="5" ry="5.5" fill="#1a1a2e" />
      <circle cx="36" cy="40" r="1.5" fill="white" />
      <path d="M57 43 C60 39, 64 39, 67 43" stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </>
  ),
  neutral: (
    <>
      <ellipse cx="38" cy="42" rx="5" ry="5" fill="#1a1a2e" />
      <ellipse cx="62" cy="42" rx="5" ry="5" fill="#1a1a2e" />
      <circle cx="36.5" cy="40.5" r="1.5" fill="white" />
      <circle cx="60.5" cy="40.5" r="1.5" fill="white" />
    </>
  ),
}

// Bouche selon l'humeur
const moodMouth: Record<MascotMood, React.ReactNode> = {
  happy: (
    <path d="M42 56 C46 62, 54 62, 58 56" stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  ),
  thinking: (
    <circle cx="53" cy="58" r="3" fill="#1a1a2e" />
  ),
  celebrating: (
    <path d="M40 55 C44 64, 56 64, 60 55" stroke="#1a1a2e" strokeWidth="2.5" fill="#1a1a2e" strokeLinecap="round" />
  ),
  encouraging: (
    <path d="M43 56 C47 61, 53 61, 57 56" stroke="#1a1a2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  ),
  neutral: (
    <path d="M44 57 L56 57" stroke="#1a1a2e" strokeWidth="2.5" strokeLinecap="round" />
  ),
}

export function Mascot({ mood = 'happy', size = 'md', className, animate = true }: MascotProps) {
  const colors = moodColors[mood]

  return (
    <div className={cn(sizeMap[size], animate && 'transition-all duration-500', className)}>
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(
          'w-full h-full drop-shadow-md',
          animate && mood === 'celebrating' && 'animate-bounce',
          animate && mood === 'thinking' && 'animate-pulse',
        )}
      >
        {/* Corps — forme blob arrondie */}
        <path
          d="M50 12 C72 12, 88 28, 88 50 C88 72, 72 88, 50 88 C28 88, 12 72, 12 50 C12 28, 28 12, 50 12Z"
          fill={colors.body}
          className="transition-colors duration-500"
        />

        {/* Petites oreilles / antennes */}
        <circle cx="28" cy="22" r="6" fill={colors.body} className="transition-colors duration-500" />
        <circle cx="72" cy="22" r="6" fill={colors.body} className="transition-colors duration-500" />

        {/* Joues */}
        <circle cx="28" cy="52" r="6" fill={colors.cheeks} opacity="0.6" className="transition-colors duration-500" />
        <circle cx="72" cy="52" r="6" fill={colors.cheeks} opacity="0.6" className="transition-colors duration-500" />

        {/* Sourcils pour le thinking */}
        {mood === 'thinking' && (
          <>
            <path d="M33 34 C35 31, 41 31, 43 34" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M57 34 C59 31, 65 31, 67 34" stroke="#1a1a2e" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        )}

        {/* Yeux */}
        {moodEyes[mood]}

        {/* Bouche */}
        {moodMouth[mood]}

        {/* Étoiles pour celebrating */}
        {mood === 'celebrating' && (
          <>
            <path d="M18 15 L20 10 L22 15 L27 13 L24 17 L29 19 L24 20 L26 25 L22 22 L20 27 L18 22 L14 25 L16 20 L11 19 L16 17 L13 13Z" fill="#ffc940" />
            <path d="M78 15 L80 10 L82 15 L87 13 L84 17 L89 19 L84 20 L86 25 L82 22 L80 27 L78 22 L74 25 L76 20 L71 19 L76 17 L73 13Z" fill="#ffc940" />
          </>
        )}
      </svg>
    </div>
  )
}
