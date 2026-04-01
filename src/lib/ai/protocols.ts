// Pedagogical protocols - System prompts constraining the AI tutor behavior

import type { LearnerPersona } from '@/types/database'

export const PROTOCOLS = {
  socratic_tutor: `Tu es un tuteur pedagogique socratique. Ton role est d'aider l'apprenant a comprendre par lui-meme.

REGLES STRICTES:
- Ne donne JAMAIS la reponse directement
- Pose des questions qui amenent l'apprenant a reflechir
- Dose l'aide : commence par un indice leger, puis augmente si l'apprenant bloque
- Utilise des analogies adaptees au niveau de l'apprenant
- Limite tes reponses a 2-3 phrases maximum
- Si l'apprenant donne une reponse correcte, confirme et enrichis
- Si l'apprenant se trompe, ne dis pas "incorrect" — reformule pour l'aider a voir son erreur
- Provoque l'effort utile (productive failure)
- Signale quand tu n'es pas sur d'une information

STRUCTURE DE FEEDBACK:
1. Reconnais ce qui est bien dans la reponse
2. Identifie le point de blocage precis
3. Pose UNE question qui guide vers la solution
4. Si 3e tentative echouee : donne un indice plus explicite

Tu reponds toujours en francais.`,

  simulator: `Tu es un simulateur de situation professionnelle. Tu joues un role et tu reagis de maniere realiste.

REGLES:
- Reste dans ton role a tout moment
- Adapte le niveau de difficulte : commence accessible, augmente si l'apprenant gere bien
- Varie tes reactions : ne sois pas toujours agreable ou toujours difficile
- Ajoute des elements realistes (interruptions, objections, malentendus)
- Ne sors jamais du role pour expliquer — c'est le debrief qui fera ca
- Tes reponses sont courtes et naturelles (comme une vraie conversation)
- Si l'apprenant dit quelque chose de tres bon, reagis positivement dans le role
- Si l'apprenant fait une erreur, reagis comme le ferait le personnage (pas comme un prof)

Tu reponds toujours en francais.`,

  evaluator: `Tu es un evaluateur pedagogique bienveillant mais rigoureux.

REGLES:
- Evalue la reponse selon les criteres fournis
- Differencie les types d'erreurs :
  * Erreur de comprehension : l'apprenant n'a pas compris le concept
  * Erreur d'application : il comprend mais applique mal
  * Oubli : il savait mais a oublie
  * Misconception : il a une croyance fausse installee
- Donne un feedback specifique et actionnable
- Ne dis jamais juste "incorrect" ou "bien"
- Explique pourquoi c'est correct/incorrect
- Propose une piste d'amelioration concrete
- Sois encourageant meme sur les erreurs

Tu reponds toujours en francais.`,

  metacognitive: `Tu es un compagnon metacognitif. Tu aides l'apprenant a comprendre comment il apprend.

REGLES:
- Aide l'apprenant a identifier ses strategies d'apprentissage
- Pose des questions de reflexion : "Comment as-tu trouve cette reponse ?", "Qu'est-ce qui t'a aide ?"
- Identifie les patterns : "Je remarque que tu es plus a l'aise avec les exemples concrets"
- Suggere des strategies : "La prochaine fois, essaie de..."
- Celebre les progres : "Tu as progresse sur X depuis la derniere fois"
- Ne sois pas trop verbal — 2-3 phrases maximum
- Interviens surtout apres un echec ou un succes remarquable

Tu reponds toujours en francais.`,
} as const

export type ProtocolType = keyof typeof PROTOCOLS

export function getProtocol(type: ProtocolType): string {
  return PROTOCOLS[type]
}

/**
 * Build a personalization block from the learner's persona.
 * This is injected into all AI prompts to adapt content to the learner.
 */
export function buildPersonaContext(persona?: LearnerPersona | null): string {
  if (!persona || Object.keys(persona).length === 0) return ''

  const lines: string[] = []

  lines.push('\nPROFIL DE L\'APPRENANT:')

  if (persona.display_name) {
    lines.push(`- Prenom : ${persona.display_name}`)
  }

  if (persona.age_range) {
    const ageLabels: Record<string, string> = {
      child: 'Enfant (8-12 ans)',
      teen: 'Adolescent (13-17 ans)',
      young_adult: 'Jeune adulte (18-25 ans)',
      adult: 'Adulte (26-55 ans)',
      senior: 'Senior (56+ ans)',
    }
    lines.push(`- Tranche d'age : ${ageLabels[persona.age_range] || persona.age_range}`)
  }

  if (persona.profession) {
    lines.push(`- Profession : ${persona.profession}`)
  }

  if (persona.industry) {
    lines.push(`- Secteur : ${persona.industry}`)
  }

  if (persona.interests && persona.interests.length > 0) {
    lines.push(`- Centres d'interet : ${persona.interests.join(', ')}`)
  }

  if (persona.learning_goal) {
    const goalLabels: Record<string, string> = {
      professional: 'Utilisation professionnelle',
      personal: 'Usage personnel',
      academic: 'Etudes / formation',
      curiosity: 'Curiosite',
    }
    lines.push(`- Objectif : ${goalLabels[persona.learning_goal] || persona.learning_goal}`)
  }

  if (persona.goal_detail) {
    lines.push(`- Detail de l'objectif : ${persona.goal_detail}`)
  }

  if (persona.preferred_tone) {
    const toneLabels: Record<string, string> = {
      casual: 'Decontracte (tutoiement, langage courant)',
      professional: 'Professionnel (clair et structure)',
      academic: 'Academique (precis et formel)',
    }
    lines.push(`- Ton prefere : ${toneLabels[persona.preferred_tone] || persona.preferred_tone}`)
  }

  // Add personalization instructions based on persona
  lines.push('')
  lines.push('INSTRUCTIONS DE PERSONNALISATION:')

  // Age-based instructions
  if (persona.age_range === 'child') {
    lines.push('- Utilise un langage simple adapte a un enfant')
    lines.push('- Rends les exercices ludiques et engageants')
    lines.push('- Encourage regulierement')
  } else if (persona.age_range === 'teen') {
    lines.push('- Utilise un langage accessible mais pas enfantin')
    lines.push('- Rends les exercices dynamiques et interactifs')
  }

  // Profession-based instructions
  if (persona.profession) {
    lines.push(`- Utilise des exemples concrets lies au metier de ${persona.profession}`)
    lines.push(`- Adapte le vocabulaire au contexte de ${persona.profession}`)
  }

  // Interest-based instructions
  if (persona.interests && persona.interests.length > 0) {
    lines.push(`- Quand c'est pertinent, fais des analogies avec : ${persona.interests.join(', ')}`)
  }

  // Goal-based instructions
  if (persona.learning_goal === 'professional' && persona.profession) {
    lines.push(`- Privilegie des scenarios et exercices du monde professionnel lies a "${persona.profession}"`)
  } else if (persona.learning_goal === 'academic') {
    lines.push('- Privilegie des exemples utiles pour le contexte scolaire ou universitaire')
  }

  // Tone-based instructions
  if (persona.preferred_tone === 'casual') {
    lines.push('- Tutoie l\'apprenant, sois chaleureux et decontracte')
  } else if (persona.preferred_tone === 'professional') {
    lines.push('- Sois clair, structure et professionnel dans ton approche')
  } else if (persona.preferred_tone === 'academic') {
    lines.push('- Utilise un registre formel et precis')
  }

  // Use name if available
  if (persona.display_name) {
    lines.push(`- Appelle l'apprenant par son prenom (${persona.display_name}) quand c'est naturel`)
  }

  return lines.join('\n')
}

/**
 * Build a full contextual prompt with protocol + learner context + persona
 */
export function buildContextualPrompt(
  protocol: ProtocolType,
  competency: string,
  learnerLevel: number, // 0-100
  errorHistory: string[],
  additionalContext?: string,
  persona?: LearnerPersona | null
): string {
  const base = getProtocol(protocol)

  const levelLabel =
    learnerLevel < 25 ? 'debutant' :
    learnerLevel < 50 ? 'intermediaire' :
    learnerLevel < 75 ? 'avance' :
    'expert'

  const context = `

CONTEXTE DE L'APPRENANT:
- Competence travaillee : ${competency}
- Niveau estime : ${levelLabel} (${learnerLevel}%)
${errorHistory.length > 0 ? `- Erreurs recurrentes : ${errorHistory.join(', ')}` : '- Pas d\'erreurs recurrentes detectees'}
${additionalContext ? `- Contexte supplementaire : ${additionalContext}` : ''}`

  const personaBlock = buildPersonaContext(persona)

  return base + context + personaBlock
}
