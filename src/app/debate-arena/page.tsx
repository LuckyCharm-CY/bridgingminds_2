'use client'
import { Suspense, useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import DebateLobby from '@/components/debate/DebateLobby'
import DebatePrepPhase from '@/components/debate/DebatePrepPhase'
import DebateRoom from '@/components/debate/DebateRoom'
import Leaderboard from '@/components/debate/Leaderboard'
import FeedbackPanel from '@/components/simulation/FeedbackPanel'
import { Loader2 } from 'lucide-react'
import type { DebateRoom as TDebateRoom, SpeechScore } from '@/types'
import { saveSession } from '@/lib/stats'
import { useAuth } from '@/lib/auth/context'
import { createClient } from '@/lib/supabase/client'

type Phase = 'lobby' | 'prep' | 'debate' | 'scoring' | 'feedback'

function DebateArenaContent() {
  const searchParams = useSearchParams()
  const roomParam = searchParams.get('room')
  const { user } = useAuth()

  const [phase, setPhase] = useState<Phase>('lobby')
  const [room, setRoom] = useState<TDebateRoom | null>(null)
  const [score, setScore] = useState<SpeechScore | null>(null)
  const [prepNotes, setPrepNotes] = useState('')
  const [currentUserId, setCurrentUserId] = useState(user?.id ?? 'demo-user')
  const [startTime, setStartTime] = useState(0)

  // Load room from Supabase when arriving via invite link
  useEffect(() => {
    if (!roomParam || !user) return
    const supabase = createClient()
    supabase
      .from('debate_rooms')
      .select('*, debate_participants(*)')
      .eq('id', roomParam)
      .single()
      .then(({ data }) => {
        if (!data) return
        const builtRoom: TDebateRoom = {
          id: data.id,
          topic: data.topic,
          status: data.status,
          participants: (data.debate_participants ?? []).map((p: {
            user_id: string; username: string; side: string; score: number; is_ai: boolean
          }) => ({
            userId: p.user_id,
            username: p.username,
            side: p.side as 'for' | 'against',
            score: p.score,
            isAI: p.is_ai,
          })),
          rounds: [],
          createdAt: data.created_at,
        }
        setRoom(builtRoom)
        setCurrentUserId(user.id)
        setStartTime(Date.now())
        setPhase('prep')
      })
  }, [roomParam, user]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleJoin = (r: TDebateRoom, userId: string) => {
    setRoom(r)
    setCurrentUserId(userId)
    setStartTime(Date.now())
    setPhase('prep')
  }

  const handlePrepReady = (notes: string) => {
    setPrepNotes(notes)
    setPhase('debate')
  }

  const handleEnd = async () => {
    setPhase('scoring')
    const durationMins = (Date.now() - startTime) / 60000
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: 'Structured debate — opening arguments, rebuttals, closing statements.',
          scenarioType: 'debate',
          durationMins,
        }),
      })
      const json = await res.json()
      if (json.data) { setScore(json.data); saveSession(json.data.overall, durationMins) }
    } finally { setPhase('feedback') }
  }

  const handleRestart = () => {
    setPhase('lobby')
    setRoom(null)
    setScore(null)
    setPrepNotes('')
  }

  return (
    <div className="relative min-h-screen">
      <div className="absolute inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(ellipse at 90% -10%, rgba(244,114,182,0.04) 0%, transparent 55%)' }} />

      <div className="relative z-10 max-w-5xl mx-auto px-5 pt-[72px] pb-32 md:pb-12">

        {phase === 'lobby' && (
          <div className="animate-in space-y-6">
            <div>
              <h1 className="font-display text-title1 text-[var(--text-primary)]">Debate Arena</h1>
              <p className="text-[var(--text-secondary)] text-[14px] mt-1">
                Match against AI or invite a friend. Build your argument. Win the exchange.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              <div className="lg:col-span-3 glass-card rounded-[20px] p-5">
                <DebateLobby onJoin={handleJoin} />
              </div>
              <div className="lg:col-span-2">
                <Leaderboard />
              </div>
            </div>
          </div>
        )}

        {phase === 'prep' && room && (
          <div className="max-w-xl mx-auto">
            <div className="mb-6">
              <h1 className="font-display text-title1 text-[var(--text-primary)]">Prepare</h1>
              <p className="text-[var(--text-secondary)] text-[14px] mt-1">
                5 minutes to plan your argument before the battle starts.
              </p>
            </div>
            <DebatePrepPhase room={room} currentUserId={currentUserId} onReady={handlePrepReady} />
          </div>
        )}

        {phase === 'debate' && room && (
          <div className="animate-in">
            <div className="mb-5">
              <h1 className="font-display text-title1 text-[var(--text-primary)]">Debate</h1>
            </div>
            <DebateRoom room={room} currentUserId={currentUserId} prepNotes={prepNotes} onEnd={handleEnd} />
          </div>
        )}

        {phase === 'scoring' && (
          <div className="flex flex-col items-center gap-5 py-28 animate-in">
            <div className="w-14 h-14 rounded-full border border-[var(--border-base)] flex items-center justify-center">
              <Loader2 size={22} className="text-[var(--accent)] animate-spin" strokeWidth={1.5} />
            </div>
            <div className="text-center">
              <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">Scoring…</p>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1">Evaluating argument quality</p>
            </div>
          </div>
        )}

        {phase === 'feedback' && (
          <div className="animate-in max-w-xl mx-auto space-y-4">
            <div>
              <p className="font-display font-bold text-[20px] text-[var(--text-primary)]">Debate complete</p>
              {room?.topic && <p className="text-[13px] text-[var(--text-tertiary)] mt-0.5 truncate">"{room.topic}"</p>}
            </div>
            {score ? (
              <FeedbackPanel score={score} onRestart={handleRestart} />
            ) : (
              <div className="glass-card rounded-[20px] p-8 text-center space-y-4">
                <p className="text-[var(--text-secondary)] text-[15px]">Scoring unavailable — check Anthropic API credits.</p>
                <button onClick={handleRestart} className="btn btn-glass btn-sm inline-flex">Back to lobby</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function DebateArenaPage() {
  return <Suspense><DebateArenaContent /></Suspense>
}
