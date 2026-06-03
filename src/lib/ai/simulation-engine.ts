import Anthropic from '@anthropic-ai/sdk'
import type { ScenarioType, Difficulty, AIResponsePayload, EmotionLabel } from '@/types'
import { getScenarioSystemPrompt } from './prompts'

function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set. Add it to .env.local.')
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
}

export interface ConversationMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface SimulationOptions {
  scenarioType: ScenarioType
  difficulty: Difficulty
  history: ConversationMessage[]
  userMessage: string
  topic?: string        // debate motion — used to detect off-topic replies
}

export async function runSimulation(options: SimulationOptions): Promise<AIResponsePayload> {
  const { scenarioType, difficulty, history, userMessage, topic } = options
  let systemPrompt = getScenarioSystemPrompt(scenarioType, difficulty)

  if (topic) {
    systemPrompt += `\n\n━━━ DEBATE MOTION ━━━\nThe motion under debate is: "${topic}"\nStay strictly on this motion. If the user goes off-topic, redirect them as instructed.`
  }

  const messages: Anthropic.MessageParam[] = [
    ...history
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: userMessage },
  ]

  const client = getClient()
  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 180,   // responses are 2–4 sentences; this caps runaway output
    system: systemPrompt,
    messages,
    temperature: difficulty === 'hard' ? 0.95 : difficulty === 'medium' ? 0.8 : 0.65,
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  const emotion = inferEmotion(text, scenarioType)

  return { message: text, emotion, difficulty }
}

function inferEmotion(text: string, scenarioType: ScenarioType): EmotionLabel {
  const lower = text.toLowerCase()
  if (scenarioType === 'angry_customer') {
    if (lower.includes('unacceptable') || lower.includes('furious') || lower.includes('ridiculous')) return 'angry'
    return 'angry'
  }
  if (lower.includes('excellent') || lower.includes('great job') || lower.includes('well done')) return 'happy'
  if (lower.includes('interesting') || lower.includes('tell me more')) return 'surprised'
  if (lower.includes('concern') || lower.includes('worried')) return 'fearful'
  return 'neutral'
}

export function adaptDifficulty(currentDifficulty: Difficulty, recentScores: number[]): Difficulty {
  if (recentScores.length < 2) return currentDifficulty
  const avg = recentScores.slice(-3).reduce((a, b) => a + b, 0) / Math.min(recentScores.length, 3)
  if (avg >= 80 && currentDifficulty !== 'hard') return currentDifficulty === 'easy' ? 'medium' : 'hard'
  if (avg < 40 && currentDifficulty !== 'easy') return currentDifficulty === 'hard' ? 'medium' : 'easy'
  return currentDifficulty
}
