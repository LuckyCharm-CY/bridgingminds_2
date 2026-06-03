import { NextRequest, NextResponse } from 'next/server'
import type { SpeechSession } from '@/types'

// In-memory store for MVP (replace with Supabase in production)
const sessions: SpeechSession[] = []

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  const filtered = userId ? sessions.filter((s) => s.userId === userId) : sessions
  return NextResponse.json({ data: filtered.slice(-20).reverse() })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const session = { ...body, id: crypto.randomUUID(), createdAt: new Date().toISOString() } as SpeechSession
    sessions.push(session)
    return NextResponse.json({ data: session }, { status: 201 })
  } catch (err) {
    console.error('[sessions]', err)
    return NextResponse.json({ error: 'Failed to save session' }, { status: 500 })
  }
}
