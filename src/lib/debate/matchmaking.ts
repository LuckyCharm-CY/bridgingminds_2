import type { DebateRoom, DebateParticipant, DebateSide } from '@/types'
import { v4 as uuidv4 } from 'uuid'

export const DEBATE_TOPICS = [
  'AI should replace human teachers',
  'Social media does more harm than good',
  'Remote work is better than office work',
  'Governments should regulate AI development',
  'University degrees are becoming obsolete',
  'Electric vehicles are the future of transport',
  'The 4-day work week should be standard',
  'Cryptocurrency will replace traditional banking',
  'Space exploration funding should be redirected to Earth problems',
  'Mandatory voting should be implemented globally',
]

// In-memory matchmaking queue (replace with Redis in production)
const waitingQueue: Map<string, { userId: string; username: string; joinedAt: number }> = new Map()
const activeRooms: Map<string, DebateRoom> = new Map()

export function joinMatchmakingQueue(userId: string, username: string): { status: 'waiting' | 'matched'; room?: DebateRoom } {
  // Check if there's already someone waiting
  const waiting = Array.from(waitingQueue.values()).find((p) => p.userId !== userId)

  if (waiting) {
    // Match found — create a room
    const topic = DEBATE_TOPICS[Math.floor(Math.random() * DEBATE_TOPICS.length)]
    const roomId = uuidv4()

    const participant1: DebateParticipant = {
      userId: waiting.userId,
      username: waiting.username,
      side: 'for',
      score: 0,
      isAI: false,
    }
    const participant2: DebateParticipant = {
      userId,
      username,
      side: 'against',
      score: 0,
      isAI: false,
    }

    const room: DebateRoom = {
      id: roomId,
      topic,
      status: 'matched',
      participants: [participant1, participant2],
      rounds: [],
      createdAt: new Date().toISOString(),
    }

    activeRooms.set(roomId, room)
    waitingQueue.delete(waiting.userId)

    return { status: 'matched', room }
  }

  // No match — add to queue
  waitingQueue.set(userId, { userId, username, joinedAt: Date.now() })
  return { status: 'waiting' }
}

export function createAIDebateRoom(userId: string, username: string, difficulty: string): DebateRoom {
  const topic = DEBATE_TOPICS[Math.floor(Math.random() * DEBATE_TOPICS.length)]
  const roomId = uuidv4()

  const humanSide: DebateSide = Math.random() > 0.5 ? 'for' : 'against'
  const aiSide: DebateSide = humanSide === 'for' ? 'against' : 'for'

  const room: DebateRoom = {
    id: roomId,
    topic,
    status: 'in_progress',
    participants: [
      { userId, username, side: humanSide, score: 0, isAI: false },
      { userId: 'ai-opponent', username: `AI (${difficulty})`, side: aiSide, score: 0, isAI: true },
    ],
    rounds: [],
    createdAt: new Date().toISOString(),
  }

  activeRooms.set(roomId, room)
  return room
}

export function getRoom(roomId: string): DebateRoom | undefined {
  return activeRooms.get(roomId)
}

export function getMockLeaderboard() {
  return [
    { rank: 1, userId: 'u1', username: 'SpeakMaster', totalScore: 4820, debates: 38, wins: 30, winRate: 79, avgScore: 87 },
    { rank: 2, userId: 'u2', username: 'RhetoricQueen', totalScore: 4210, debates: 32, wins: 24, winRate: 75, avgScore: 84 },
    { rank: 3, userId: 'u3', username: 'DebateKing99', totalScore: 3950, debates: 45, wins: 31, winRate: 69, avgScore: 79 },
    { rank: 4, userId: 'u4', username: 'Eloquent_Dev', totalScore: 3400, debates: 29, wins: 19, winRate: 66, avgScore: 76 },
    { rank: 5, userId: 'u5', username: 'VoiceOfReason', totalScore: 3100, debates: 22, wins: 14, winRate: 64, avgScore: 73 },
  ]
}
