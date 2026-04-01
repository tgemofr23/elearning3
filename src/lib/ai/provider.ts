// LLM Provider abstraction - allows switching between OpenAI, Claude, etc.

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ChatOptions {
  temperature?: number
  maxTokens?: number
  stream?: boolean
}

export interface EvaluationResult {
  score: number // 0-100
  feedback: string
  errorType: string | null
  suggestions: string[]
}

export interface AIProvider {
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<string>
  chatStream(messages: ChatMessage[], options?: ChatOptions): AsyncIterable<string>
  evaluate(prompt: string, response: string, rubric: string): Promise<EvaluationResult>
  transcribeAudio(audioBlob: Blob): Promise<string>
  textToSpeech(text: string): Promise<ArrayBuffer>
}

export type ProviderType = 'openai' | 'claude'

let currentProvider: AIProvider | null = null
let currentProviderType: ProviderType = 'openai'

export async function getAIProvider(type?: ProviderType): Promise<AIProvider> {
  const requestedType = type ?? currentProviderType

  if (currentProvider && requestedType === currentProviderType) {
    return currentProvider
  }

  switch (requestedType) {
    case 'openai': {
      const { OpenAIProvider } = await import('./openai')
      currentProvider = new OpenAIProvider()
      currentProviderType = 'openai'
      break
    }
    case 'claude': {
      // TODO: Implement Claude provider
      throw new Error('Claude provider not yet implemented')
    }
  }

  return currentProvider!
}
