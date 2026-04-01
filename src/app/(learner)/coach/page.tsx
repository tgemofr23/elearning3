'use client'

import { CoachChat } from '@/components/coach/coach-chat'

export default function CoachPage() {
  return (
    <div className="h-[calc(100dvh-4rem)]">
      <CoachChat
        protocol="socratic_tutor"
        welcomeMessage="Salut ! Je suis ton coach pédagogique pour apprendre à utiliser ChatGPT efficacement. Pose-moi tes questions, je t'aide à comprendre par toi-même !"
      />
    </div>
  )
}
