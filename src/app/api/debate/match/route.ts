import { NextRequest, NextResponse } from 'next/server'
import { joinMatchmakingQueue, createAIDebateRoom } from '@/lib/debate/matchmaking'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { userId, username, mode, difficulty } = body as {
      userId: string
      username: string
      mode: 'ai' | 'human'
      difficulty?: string
    }

    if (!userId || !username) {
      return NextResponse.json({ error: 'userId and username are required' }, { status: 400 })
    }

    if (mode === 'ai') {
      const room = createAIDebateRoom(userId, username, difficulty ?? 'medium')
      return NextResponse.json({ data: room })
    }

    const result = joinMatchmakingQueue(userId, username)
    return NextResponse.json({ data: result })
  } catch (err) {
    console.error('[debate/match]', err)
    return NextResponse.json({ error: 'Matchmaking failed' }, { status: 500 })
  }
}
