import { NextResponse } from 'next/server'
import { getMockLeaderboard } from '@/lib/debate/matchmaking'

export async function GET() {
  const leaderboard = getMockLeaderboard()
  return NextResponse.json({ data: leaderboard })
}
