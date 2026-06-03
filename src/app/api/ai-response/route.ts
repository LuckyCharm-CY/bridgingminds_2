import { NextRequest, NextResponse } from 'next/server'
import { runSimulation } from '@/lib/ai/simulation-engine'
import type { ScenarioType, Difficulty } from '@/types'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { scenarioType, difficulty, history, userMessage, topic } = body as {
      scenarioType: ScenarioType
      difficulty: Difficulty
      history: { role: 'user' | 'assistant'; content: string }[]
      userMessage: string
      topic?: string
    }

    if (!scenarioType || !userMessage) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const response = await runSimulation({
      scenarioType,
      difficulty: difficulty ?? 'medium',
      history,
      userMessage,
      topic,
    })

    return NextResponse.json({ data: response })
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('429') || msg.includes('quota')) {
      return NextResponse.json({ error: 'OpenAI quota exceeded — add billing credits at platform.openai.com' }, { status: 429 })
    }
    console.error('[ai-response]', msg)
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 500 })
  }
}
