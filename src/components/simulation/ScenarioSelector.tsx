'use client'
import { useState } from 'react'
import {
  Briefcase, Flame, GraduationCap, Swords, Users, Presentation,
  ArrowRight
} from 'lucide-react'
import type { ScenarioType, Difficulty } from '@/types'
import { cn } from '@/lib/utils'

const SCENARIOS: {
  type: ScenarioType
  icon: typeof Briefcase
  title: string
  sub: string
  iconBg: string
  iconColor: string
  activeBorder: string
  activeGlow: string
}[] = [
  {
    type: 'job_interview',
    icon: Briefcase,
    title: 'Job Interview',
    sub: 'Hiring manager',
    iconBg: 'rgba(108,111,253,0.12)',
    iconColor: '#a5b4fc',
    activeBorder: 'rgba(108,111,253,0.35)',
    activeGlow: 'rgba(108,111,253,0.07)',
  },
  {
    type: 'angry_customer',
    icon: Flame,
    title: 'Hot Seat',
    sub: 'Angry customer',
    iconBg: 'rgba(255,69,58,0.12)',
    iconColor: '#fca5a5',
    activeBorder: 'rgba(255,69,58,0.3)',
    activeGlow: 'rgba(255,69,58,0.06)',
  },
  {
    type: 'university_professor',
    icon: GraduationCap,
    title: 'The Grilling',
    sub: 'Oral defence',
    iconBg: 'rgba(255,159,10,0.12)',
    iconColor: '#fcd34d',
    activeBorder: 'rgba(255,159,10,0.3)',
    activeGlow: 'rgba(255,159,10,0.06)',
  },
  {
    type: 'debate_opponent',
    icon: Swords,
    title: 'Debate',
    sub: 'Take a stance',
    iconBg: 'rgba(244,114,182,0.1)',
    iconColor: '#f9a8d4',
    activeBorder: 'rgba(244,114,182,0.3)',
    activeGlow: 'rgba(244,114,182,0.05)',
  },
  {
    type: 'networking',
    icon: Users,
    title: 'Networking',
    sub: 'First impressions',
    iconBg: 'rgba(50,215,75,0.1)',
    iconColor: '#6ee7b7',
    activeBorder: 'rgba(50,215,75,0.28)',
    activeGlow: 'rgba(50,215,75,0.05)',
  },
  {
    type: 'presentation',
    icon: Presentation,
    title: 'Pitch It',
    sub: 'Present & defend',
    iconBg: 'rgba(192,132,252,0.12)',
    iconColor: '#d8b4fe',
    activeBorder: 'rgba(192,132,252,0.3)',
    activeGlow: 'rgba(192,132,252,0.06)',
  },
]

const DIFF: { value: Difficulty; label: string; sub: string }[] = [
  { value: 'easy',   label: 'Chill',   sub: 'Low stakes' },
  { value: 'medium', label: 'Real',    sub: 'As it happens' },
  { value: 'hard',   label: 'Brutal',  sub: 'No mercy' },
]

export default function ScenarioSelector({ onStart }: { onStart: (t: ScenarioType, d: Difficulty) => void }) {
  const [selected, setSelected] = useState<ScenarioType>('job_interview')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const sel = SCENARIOS.find((s) => s.type === selected)!

  return (
    <div className="animate-in space-y-6">
      {/* Scenario grid */}
      <div>
        <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em] mb-3">SCENARIO</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {SCENARIOS.map((s) => {
            const active = selected === s.type
            return (
              <button
                key={s.type}
                onClick={() => setSelected(s.type)}
                className="text-left rounded-[16px] border p-4 transition-all duration-150 card-interactive"
                style={{
                  background: active
                    ? `radial-gradient(ellipse at top left, ${s.activeGlow} 0%, var(--surface-1) 70%)`
                    : 'var(--surface-1)',
                  borderColor: active ? s.activeBorder : 'var(--border-subtle)',
                  transform: active ? 'scale(1.01)' : 'scale(1)',
                }}
              >
                <div className="icon-container icon-sm mb-2.5" style={{ background: s.iconBg }}>
                  <s.icon size={15} style={{ color: s.iconColor }} strokeWidth={2} />
                </div>
                <div className="font-display font-semibold text-[13px] text-[var(--text-primary)] leading-tight">{s.title}</div>
                <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5 font-medium">{s.sub}</div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Difficulty */}
      <div>
        <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em] mb-3">DIFFICULTY</p>
        <div className="grid grid-cols-3 gap-2">
          {DIFF.map((d) => {
            const active = difficulty === d.value
            return (
              <button
                key={d.value}
                onClick={() => setDifficulty(d.value)}
                className={cn(
                  'py-3 px-2 rounded-[14px] border text-center transition-all duration-150 card-interactive',
                  active
                    ? 'bg-[var(--surface-3)] border-[var(--border-strong)]'
                    : 'bg-[var(--surface-1)] border-[var(--border-subtle)]'
                )}
              >
                <div className={cn('font-display font-bold text-[14px]',
                  active ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]')}>
                  {d.label}
                </div>
                <div className={cn('text-[11px] mt-0.5 font-medium',
                  active ? 'text-[var(--text-secondary)]' : 'text-[var(--text-quaternary)]')}>
                  {d.sub}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* CTA */}
      <button
        onClick={() => onStart(selected, difficulty)}
        className="btn btn-primary btn-lg w-full"
      >
        <sel.icon size={16} strokeWidth={2} />
        Start {sel.title}
        <ArrowRight size={15} strokeWidth={2} />
      </button>
    </div>
  )
}
