/**
 * Assessment Engine - Évaluation des réponses apprenants
 *
 * Gère l'évaluation automatique :
 * - MCQ : correction directe
 * - Questions ouvertes : évaluation IA
 * - Recall : comparaison sémantique IA
 * - Case study / Real challenge : évaluation par rubrique IA
 *
 * Supporte la personnalisation via LearnerPersona :
 * - Adapte le feedback au profil de l'apprenant (ton, vocabulaire, exemples)
 */

import { getAIProvider, type EvaluationResult } from '@/lib/ai/provider'
import { buildPersonaContext } from '@/lib/ai/protocols'
import type { LearningAtom, AtomType, LearnerPersona } from '@/types/database'

// --- Types ---

export interface AssessmentInput {
  atom: LearningAtom
  userResponse: string | Record<string, unknown>
  timeSpentSeconds: number
  persona?: LearnerPersona | null // Optional learner persona for personalized feedback
}

export interface AssessmentOutput {
  score: number           // 0-100
  feedback: string
  errorType: string | null
  isCorrect: boolean
  details?: Record<string, unknown>
}

// --- Assessment Engine ---

export class AssessmentEngine {
  /**
   * Évalue une réponse selon le type d'atome
   */
  async evaluate(input: AssessmentInput): Promise<AssessmentOutput> {
    const { atom, userResponse, persona } = input

    switch (atom.type) {
      case 'question':
        return this.evaluateQuestion(atom, userResponse, persona)
      case 'recall':
        return this.evaluateRecall(atom, userResponse, persona)
      case 'case_study':
        return this.evaluateCaseStudy(atom, userResponse, persona)
      case 'real_challenge':
        return this.evaluateRealChallenge(atom, userResponse, persona)
      case 'simulation':
        return this.evaluateSimulation(atom, userResponse, persona)
      case 'notion':
        // Les notions n'ont pas d'évaluation — on marque comme vu
        return {
          score: 100,
          feedback: 'Contenu consulté',
          errorType: null,
          isCorrect: true,
        }
      default:
        return {
          score: 50,
          feedback: 'Type d\'atome non évaluable',
          errorType: null,
          isCorrect: true,
        }
    }
  }

  /**
   * Build persona instructions for the evaluator
   */
  private buildPersonaInstructions(persona?: LearnerPersona | null): string {
    if (!persona || Object.keys(persona).length === 0) return ''

    const personaContext = buildPersonaContext(persona)

    return `\n\n${personaContext}

ADAPTATION DU FEEDBACK:
- Adapte ton vocabulaire et tes exemples au profil ci-dessus
- Si l'apprenant a un metier, utilise des analogies de son domaine dans le feedback
- Si l'apprenant a des centres d'interet, fais des liens quand c'est pertinent
- Respecte le ton prefere de l'apprenant dans ta formulation`
  }

  /**
   * Évalue une question (MCQ ou ouverte)
   */
  private async evaluateQuestion(
    atom: LearningAtom,
    userResponse: string | Record<string, unknown>,
    persona?: LearnerPersona | null
  ): Promise<AssessmentOutput> {
    const content = atom.content as unknown as Record<string, unknown>
    const questionType = content.type as string

    if (questionType === 'mcq') {
      return this.evaluateMCQ(content, userResponse)
    }

    // Questions ouvertes (open, argued_decision)
    return this.evaluateOpenQuestion(content, userResponse, persona)
  }

  /**
   * Évalue un QCM — correction directe sans IA
   */
  private evaluateMCQ(
    content: Record<string, unknown>,
    userResponse: string | Record<string, unknown>
  ): AssessmentOutput {
    const options = content.options as Array<{
      text: string
      correct: boolean
      feedback: string
    }>

    // L'utilisateur envoie l'index ou le texte de sa réponse
    const selectedIndex = typeof userResponse === 'object'
      ? (userResponse as Record<string, unknown>).selectedIndex as number
      : parseInt(userResponse as string, 10)

    const selected = options[selectedIndex]
    if (!selected) {
      return {
        score: 0,
        feedback: 'Réponse invalide',
        errorType: 'invalid_response',
        isCorrect: false,
      }
    }

    const correctOption = options.find(o => o.correct)

    return {
      score: selected.correct ? 100 : 0,
      feedback: selected.feedback,
      errorType: selected.correct ? null : 'comprehension',
      isCorrect: selected.correct,
      details: {
        selectedText: selected.text,
        correctText: correctOption?.text,
      },
    }
  }

  /**
   * Évalue une question ouverte via IA
   */
  private async evaluateOpenQuestion(
    content: Record<string, unknown>,
    userResponse: string | Record<string, unknown>,
    persona?: LearnerPersona | null
  ): Promise<AssessmentOutput> {
    const question = content.question as string
    const rubric = content.rubric as string || ''
    const expectedElements = content.expected_elements as string[] || []
    const responseText = typeof userResponse === 'string'
      ? userResponse
      : (userResponse as Record<string, unknown>).text as string || ''

    // Construire la rubrique enrichie avec persona
    const enrichedRubric = `${rubric}
${expectedElements.length > 0 ? `\nÉléments attendus dans la réponse :\n${expectedElements.map((e, i) => `${i + 1}. ${e}`).join('\n')}` : ''}${this.buildPersonaInstructions(persona)}`

    try {
      const ai = await getAIProvider()
      const result = await ai.evaluate(question, responseText, enrichedRubric)
      return this.evaluationToOutput(result)
    } catch {
      // Fallback si l'IA n'est pas disponible
      return {
        score: 50,
        feedback: 'Évaluation automatique temporairement indisponible. Votre réponse a été enregistrée.',
        errorType: null,
        isCorrect: true,
      }
    }
  }

  /**
   * Évalue un rappel actif via IA
   */
  private async evaluateRecall(
    atom: LearningAtom,
    userResponse: string | Record<string, unknown>,
    persona?: LearnerPersona | null
  ): Promise<AssessmentOutput> {
    const content = atom.content as unknown as Record<string, unknown>
    const prompt = content.prompt as string
    const expectedAnswer = content.expected_answer as string
    const responseText = typeof userResponse === 'string'
      ? userResponse
      : (userResponse as Record<string, unknown>).text as string || ''

    const rubric = `Réponse attendue (référence, pas nécessairement mot pour mot) : ${expectedAnswer}

Critères d'évaluation :
- L'apprenant a-t-il capturé l'idée principale ?
- Les éléments clés sont-ils présents ?
- La compréhension est-elle correcte même si la formulation diffère ?
- Sois indulgent sur la formulation, strict sur le fond${this.buildPersonaInstructions(persona)}`

    try {
      const ai = await getAIProvider()
      const result = await ai.evaluate(prompt, responseText, rubric)
      return this.evaluationToOutput(result)
    } catch {
      return {
        score: 50,
        feedback: 'Évaluation automatique temporairement indisponible.',
        errorType: null,
        isCorrect: true,
      }
    }
  }

  /**
   * Évalue une étude de cas via IA
   */
  private async evaluateCaseStudy(
    atom: LearningAtom,
    userResponse: string | Record<string, unknown>,
    persona?: LearnerPersona | null
  ): Promise<AssessmentOutput> {
    const content = atom.content as unknown as Record<string, unknown>
    const scenario = content.scenario as string
    const context = content.context as string || ''
    const questions = content.questions as Array<{
      question: string
      rubric: string
    }> || []

    const responseText = typeof userResponse === 'string'
      ? userResponse
      : JSON.stringify(userResponse)

    const fullPrompt = `Scénario : ${scenario}\nContexte : ${context}\n\nQuestions posées :\n${questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n')}`
    const fullRubric = `${questions.map((q, i) => `Question ${i + 1} : ${q.rubric}`).join('\n\n')}${this.buildPersonaInstructions(persona)}`

    try {
      const ai = await getAIProvider()
      const result = await ai.evaluate(fullPrompt, responseText, fullRubric)
      return this.evaluationToOutput(result)
    } catch {
      return {
        score: 50,
        feedback: 'Évaluation automatique temporairement indisponible.',
        errorType: null,
        isCorrect: true,
      }
    }
  }

  /**
   * Évalue un défi réel — supporte le mode chat sandbox
   */
  private async evaluateRealChallenge(
    atom: LearningAtom,
    userResponse: string | Record<string, unknown>,
    persona?: LearnerPersona | null
  ): Promise<AssessmentOutput> {
    const content = atom.content as unknown as Record<string, unknown>
    const mission = content.mission as string

    // Detect challenge_chat mode (user practiced in the embedded sandbox)
    if (typeof userResponse === 'object' && (userResponse as Record<string, unknown>).type === 'challenge_chat') {
      return this.evaluateChallengeChat(
        mission,
        userResponse as Record<string, unknown>,
        persona
      )
    }

    // Fallback: legacy text-only reflection
    const expectedOutcome = content.expected_outcome as string || ''
    const reflectionQuestions = content.reflection_questions as string[] || []

    const responseText = typeof userResponse === 'string'
      ? userResponse
      : JSON.stringify(userResponse)

    const rubric = `Mission : ${mission}
Résultat attendu : ${expectedOutcome}

Évalue avec bienveillance — c'est un défi réel, l'important est la démarche :
- L'apprenant a-t-il tenté sérieusement l'exercice ?
- La réflexion est-elle pertinente ?
- Les questions de réflexion ont-elles été abordées ? (${reflectionQuestions.join(', ')})
- Score minimum 40% si l'apprenant a fait un effort sincère${this.buildPersonaInstructions(persona)}`

    try {
      const ai = await getAIProvider()
      const result = await ai.evaluate(mission, responseText, rubric)
      return this.evaluationToOutput(result)
    } catch {
      return {
        score: 60,
        feedback: 'Bravo d\'avoir relevé le défi ! Votre réponse a été enregistrée.',
        errorType: null,
        isCorrect: true,
      }
    }
  }

  /**
   * Évalue une conversation sandbox — analyse la qualité des prompts
   * et la pertinence des échanges par rapport à la mission
   */
  private async evaluateChallengeChat(
    mission: string,
    userResponse: Record<string, unknown>,
    persona?: LearnerPersona | null
  ): Promise<AssessmentOutput> {
    const conversation = userResponse.conversation as Array<{
      role: string
      content: string
    }> || []
    const evaluationCriteria = userResponse.evaluationCriteria as string || ''

    // Format conversation for analysis
    const formattedConversation = conversation
      .map(msg => `[${msg.role === 'user' ? 'APPRENANT' : 'IA'}]: ${msg.content}`)
      .join('\n\n')

    // Extract only user prompts for focused analysis
    const userPrompts = conversation
      .filter(m => m.role === 'user')
      .map((m, i) => `Prompt ${i + 1}: ${m.content}`)
      .join('\n')

    const rubric = `MISSION DU DÉFI: ${mission}

${evaluationCriteria ? `CRITÈRES SPÉCIFIQUES: ${evaluationCriteria}\n` : ''}
CONVERSATION COMPLÈTE:
${formattedConversation}

PROMPTS DE L'APPRENANT:
${userPrompts}

GRILLE D'ÉVALUATION:
1. STRUCTURE DU PROMPT (25 points):
   - Le prompt contient-il un rôle/persona clair ?
   - La tâche est-elle précisément décrite ?
   - Y a-t-il des contraintes (ton, format, longueur, public) ?

2. PERTINENCE PAR RAPPORT À LA MISSION (25 points):
   - Le prompt répond-il à la mission demandée ?
   - Le résultat obtenu de l'IA est-il exploitable ?

3. ITÉRATION ET AMÉLIORATION (25 points):
   - L'apprenant a-t-il amélioré son prompt entre les échanges ?
   - A-t-il affiné en fonction des réponses reçues ?
   - (Si un seul échange, évaluer la qualité du premier prompt)

4. QUALITÉ DU RÉSULTAT FINAL (25 points):
   - La dernière réponse de l'IA est-elle de bonne qualité ?
   - Le résultat serait-il utilisable en contexte professionnel ?

Score minimum 30% si l'apprenant a fait un effort sincère.
Sois encourageant et donne des conseils concrets pour améliorer.${this.buildPersonaInstructions(persona)}`

    try {
      const ai = await getAIProvider()
      const result = await ai.evaluate(
        `Évalue les compétences de prompting de l'apprenant dans ce défi sandbox.`,
        formattedConversation,
        rubric
      )
      return this.evaluationToOutput(result)
    } catch {
      return {
        score: 60,
        feedback: 'Bravo d\'avoir pratiqué dans le sandbox ! Votre conversation a été enregistrée.',
        errorType: null,
        isCorrect: true,
      }
    }
  }

  /**
   * Évalue une simulation — basé sur les critères définis
   */
  private async evaluateSimulation(
    atom: LearningAtom,
    userResponse: string | Record<string, unknown>,
    persona?: LearnerPersona | null
  ): Promise<AssessmentOutput> {
    const content = atom.content as unknown as Record<string, unknown>
    const evaluationCriteria = content.evaluation_criteria as string[] || []

    const responseText = typeof userResponse === 'string'
      ? userResponse
      : JSON.stringify(userResponse)

    const rubric = `Critères d'évaluation de la simulation :
${evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Évalue la qualité globale de l'interaction de l'apprenant avec le simulateur.${this.buildPersonaInstructions(persona)}`

    try {
      const ai = await getAIProvider()
      const result = await ai.evaluate(
        'Simulation interactive',
        responseText,
        rubric
      )
      return this.evaluationToOutput(result)
    } catch {
      return {
        score: 50,
        feedback: 'Évaluation de la simulation temporairement indisponible.',
        errorType: null,
        isCorrect: true,
      }
    }
  }

  /**
   * Convertit un EvaluationResult en AssessmentOutput
   */
  private evaluationToOutput(result: EvaluationResult): AssessmentOutput {
    return {
      score: result.score,
      feedback: result.feedback,
      errorType: result.errorType,
      isCorrect: result.score >= 50,
      details: {
        suggestions: result.suggestions,
      },
    }
  }
}

export const assessmentEngine = new AssessmentEngine()
