'use client'
import { useState, useEffect, useCallback } from 'react'
import { ArrowRight, Swords, Lightbulb } from 'lucide-react'
import type { DebateRoom, DebateSide } from '@/types'
import { cn } from '@/lib/utils'

const PREP_SECONDS = 300 // 5 minutes

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${sec.toString().padStart(2, '0')}`
}

// Argument starters based on side
const STARTERS: Record<DebateSide, string[]> = {
  for: [
    'State your main position clearly — "I argue that…"',
    'List 2–3 supporting reasons or examples',
    'Anticipate the opposing argument and pre-rebut it',
    'Prepare a strong closing statement',
  ],
  against: [
    'State your opposition clearly — "I argue against…"',
    'Find the biggest flaw in the FOR position',
    'List 2–3 counter-examples or evidence',
    'Prepare a strong closing statement',
  ],
}

interface Props {
  room: DebateRoom
  currentUserId: string
  onReady: (notes: string) => void
}

export default function DebatePrepPhase({ room, currentUserId, onReady }: Props) {
  const [remaining, setRemaining] = useState(PREP_SECONDS)
  const [notes, setNotes] = useState('')
  const [started, setStarted] = useState(false)

  const myParticipant = room.participants.find((p) => p.userId === currentUserId)
  const mySide: DebateSide = myParticipant?.side ?? 'for'
  const sideColor = mySide === 'for' ? 'var(--success)' : 'var(--error)'
  const sideLabel = mySide === 'for' ? 'FOR' : 'AGAINST'

  useEffect(() => {
    if (remaining <= 0) { onReady(notes); return }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => clearTimeout(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining])

  const handleReady = useCallback(() => {
    setStarted(true)
    onReady(notes)
  }, [notes, onReady])

  const pct = (remaining / PREP_SECONDS) * 100
  const urgent = remaining <= 60

  return (
    <div className="space-y-5 animate-in">

      {/* Topic + side banner */}
      <div
        className="glass-elevated rounded-[22px] p-6"
        style={{ borderColor: `${sideColor}22` }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em] mb-2">DEBATE TOPIC</p>
            <p className="font-display font-bold text-[18px] text-[var(--text-primary)] leading-snug">
              "{room.topic}"
            </p>
          </div>
          <div
            className="flex-shrink-0 px-4 py-2 rounded-[12px] font-bold text-[13px] border"
            style={{ background: `${sideColor}15`, borderColor: `${sideColor}30`, color: sideColor }}
          >
            {sideLabel}
          </div>
        </div>
        <p className="text-[13px] text-[var(--text-tertiary)] mt-3">
          You are arguing <span className="font-semibold" style={{ color: sideColor }}>{sideLabel}</span> this motion.
        </p>
      </div>

      {/* Countdown ring */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative flex items-center justify-center" style={{ width: 100, height: 100 }}>
          <svg width={100} height={100} className="absolute">
            <circle cx={50} cy={50} r={44} fill="none" stroke="var(--surface-2)" strokeWidth={5} />
            <circle
              cx={50} cy={50} r={44}
              fill="none"
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 44}
              strokeDashoffset={(1 - pct / 100) * 2 * Math.PI * 44}
              style={{
                stroke: urgent ? 'var(--error)' : 'var(--warning)',
                transform: 'rotate(-90deg)',
                transformOrigin: '50% 50%',
                transition: 'stroke-dashoffset 1s linear',
                filter: `drop-shadow(0 0 4px ${urgent ? 'rgba(255,69,58,0.5)' : 'rgba(255,159,10,0.5)'})`,
              }}
            />
          </svg>
          <div className="flex flex-col items-center">
            <span
              className={cn('font-mono font-black text-[22px] tabular-nums', urgent && 'animate-pulse')}
              style={{ color: urgent ? 'var(--error)' : 'var(--warning)' }}
            >
              {fmt(remaining)}
            </span>
            <span className="text-[8px] font-bold text-[var(--text-quaternary)] tracking-widest">PREP</span>
          </div>
        </div>
        <p className="text-[12px] text-[var(--text-tertiary)]">
          {urgent ? 'Almost time — wrap up your notes!' : 'Use this time to plan your argument'}
        </p>
      </div>

      {/* Notes area */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-semibold text-[var(--text-primary)]">Draft your arguments</p>
          <span className="badge badge-neutral text-[10px]">private — only you see this</span>
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={`Draft your case...\n\nExample:\n• Main point: ${mySide === 'for' ? 'Support the motion because...' : 'Oppose the motion because...'}\n• Evidence or example\n• Counter to their likely argument`}
          className="input resize-none"
          style={{
            height: 220,
            borderRadius: 'var(--radius-xl)',
            lineHeight: 1.6,
            fontSize: 14,
            fontFamily: 'Inter, sans-serif',
          }}
          autoFocus
        />
        <p className="text-[11px] text-[var(--text-quaternary)]">
          {notes.length} characters · {notes.trim().split(/\s+/).filter(Boolean).length} words
        </p>
      </div>

      {/* Argument starters guide */}
      <div className="glass-card rounded-[18px] p-4">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb size={13} className="text-[var(--warning)]" strokeWidth={2} />
          <p className="text-[12px] font-semibold text-[var(--text-secondary)]">Quick structure guide</p>
        </div>
        <ul className="space-y-1.5">
          {STARTERS[mySide].map((tip, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-[10px] font-bold text-[var(--text-quaternary)] mt-0.5 flex-shrink-0 tabular-nums">{i + 1}.</span>
              <span className="text-[12px] text-[var(--text-tertiary)] leading-relaxed">{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Ready button */}
      <button
        onClick={handleReady}
        disabled={started}
        className="btn btn-primary btn-lg w-full"
        style={{ background: started ? 'var(--surface-2)' : undefined }}
      >
        <Swords size={16} strokeWidth={2} />
        {started ? 'Entering arena…' : "I'm Ready — Start Debate"}
        <ArrowRight size={15} strokeWidth={2} />
      </button>

      <p className="text-center text-[11px] text-[var(--text-quaternary)]">
        Debate starts automatically when the timer runs out
      </p>
    </div>
  )
}
