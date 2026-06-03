'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  Mic2, Zap, Swords, Video, TrendingUp, Award,
  Flame, Clock, ArrowRight, ChevronRight
} from 'lucide-react'
import { loadStats, getAvgScore, type AppStats } from '@/lib/stats'

const MODES = [
  {
    href: '/simulation',
    icon: Mic2,
    title: 'Practice',
    sub: 'Interview · Debate · Pitch',
    accentColor: 'var(--accent)',
    iconBg: 'var(--accent-muted)',
    iconColor: '#a5b4fc',
    borderColor: 'var(--accent-border)',
    glowColor: 'rgba(108,111,253,0.12)',
  },
  {
    href: '/spin-challenge',
    icon: Zap,
    title: 'Daily Spin',
    sub: '3 min · Random topic',
    accentColor: 'var(--warning)',
    iconBg: 'var(--warning-muted)',
    iconColor: '#fcd34d',
    borderColor: 'rgba(255,159,10,0.2)',
    glowColor: 'rgba(255,159,10,0.08)',
  },
  {
    href: '/debate-arena',
    icon: Swords,
    title: 'Debate',
    sub: 'vs AI · vs Human',
    accentColor: '#f472b6',
    iconBg: 'rgba(244,114,182,0.1)',
    iconColor: '#f9a8d4',
    borderColor: 'rgba(244,114,182,0.18)',
    glowColor: 'rgba(244,114,182,0.07)',
  },
  {
    href: '/video-practice',
    icon: Video,
    title: 'Review',
    sub: 'Upload · Analyse · Fix',
    accentColor: 'var(--success)',
    iconBg: 'var(--success-muted)',
    iconColor: '#6ee7b7',
    borderColor: 'rgba(50,215,75,0.18)',
    glowColor: 'rgba(50,215,75,0.06)',
  },
]

function StatCard({ icon: Icon, label, value, color }: {
  icon: typeof TrendingUp; label: string; value: string | number; color: string
}) {
  return (
    <div className="glass-card rounded-[16px] p-4">
      <Icon size={14} style={{ color }} className="mb-2" />
      <div className="text-[20px] font-bold text-[var(--text-primary)] tabular-nums leading-none">{value}</div>
      <div className="text-[11px] font-medium text-[var(--text-tertiary)] mt-1">{label}</div>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState<AppStats | null>(null)
  const [greeting, setGreeting] = useState('')

  useEffect(() => {
    setStats(loadStats())
    const h = new Date().getHours()
    if (h < 5)  setGreeting('Working late.')
    else if (h < 12) setGreeting('Good morning.')
    else if (h < 17) setGreeting('Good afternoon.')
    else if (h < 21) setGreeting('Good evening.')
    else setGreeting('Good night.')
  }, [])

  const avg = stats ? getAvgScore(stats) : 0
  const hasActivity = (stats?.totalSessions ?? 0) > 0

  return (
    <div className="relative min-h-screen">
      {/* ambient */}
      <div className="orb orb-purple w-[550px] h-[550px] top-[-200px] left-[-200px] opacity-40 absolute pointer-events-none z-0"
        style={{ borderRadius: '50%', filter: 'blur(100px)', background: 'rgba(108,111,253,0.12)' }} />

      <div className="relative z-10 max-w-xl mx-auto px-5 pt-[72px] pb-32 md:pb-16 space-y-7">

        {/* ── Hero ──────────────────────────────────────── */}
        <div className="animate-in pt-2 space-y-3">
          {greeting && (
            <p className="text-[var(--text-tertiary)] text-[14px] font-medium">{greeting}</p>
          )}
          <h1 className="font-display text-display text-[var(--text-primary)]">
            Your voice.<br />
            <span className="gradient-text">Upgraded.</span>
          </h1>
          <p className="text-[var(--text-secondary)] text-[15px] leading-relaxed max-w-[260px]">
            Practice speaking. Get AI feedback. Level up.
          </p>
        </div>

        {/* ── Daily Challenge CTA ───────────────────────── */}
        <div className="animate-in-d1">
          <Link href="/spin-challenge">
            <div className="card-interactive glass-elevated rounded-[20px] p-5"
              style={{ borderColor: 'rgba(255,159,10,0.16)' }}>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-caption2 text-[var(--warning)] tracking-[0.06em]">DAILY CHALLENGE</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--warning)] animate-pulse" />
                  </div>
                  <p className="font-display font-bold text-[18px] text-[var(--text-primary)] leading-snug">
                    Spin a topic.<br />Speak for 1 minute.
                  </p>
                  <p className="text-[var(--text-tertiary)] text-[13px]">No prep. Just go.</p>
                </div>
                <div className="icon-container icon-lg flex-shrink-0 bg-[var(--warning-muted)]"
                  style={{ border: '1px solid rgba(255,159,10,0.2)' }}>
                  <Zap size={22} className="text-[var(--warning)]" strokeWidth={2} />
                </div>
              </div>
              {hasActivity && (stats?.streakDays ?? 0) > 0 && (
                <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex items-center gap-2">
                  <Flame size={12} className="text-[var(--warning)]" />
                  <span className="text-[12px] text-[var(--warning)] font-medium">
                    {stats!.streakDays} day streak — keep going
                  </span>
                </div>
              )}
            </div>
          </Link>
        </div>

        {/* ── Stats row (only shown after activity) ────── */}
        {hasActivity && (
          <div className="animate-in-d2 grid grid-cols-3 gap-2.5">
            <StatCard icon={TrendingUp} label="Sessions"   value={stats!.totalSessions}      color="var(--accent)" />
            <StatCard icon={Award}      label="Best score" value={stats!.bestScore || '—'}   color="var(--warning)" />
            <StatCard icon={Clock}      label="Avg score"  value={avg || '—'}                color="#c084fc" />
          </div>
        )}

        {/* ── Mode grid ────────────────────────────────── */}
        <div className="animate-in-d2 space-y-3">
          <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em]">MODES</p>
          <div className="grid grid-cols-2 gap-2.5">
            {MODES.map(({ href, icon: Icon, title, sub, iconBg, iconColor, borderColor, glowColor }) => (
              <Link key={href} href={href}>
                <div
                  className="card-interactive rounded-[18px] p-4 border"
                  style={{
                    background: `radial-gradient(ellipse at top left, ${glowColor} 0%, var(--surface-1) 60%)`,
                    borderColor,
                  }}
                >
                  <div className="icon-container icon-sm mb-3" style={{ background: iconBg }}>
                    <Icon size={16} style={{ color: iconColor }} strokeWidth={2} />
                  </div>
                  <div className="font-display font-bold text-[14px] text-[var(--text-primary)] leading-tight">{title}</div>
                  <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5 font-medium">{sub}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Quick tip / empty state ───────────────────── */}
        {!hasActivity && (
          <div className="animate-in-d3 glass-card rounded-[18px] p-5">
            <div className="flex items-start gap-3.5">
              <div className="icon-container icon-sm bg-[var(--accent-muted)] flex-shrink-0">
                <TrendingUp size={14} className="text-[#a5b4fc]" strokeWidth={2} />
              </div>
              <div>
                <p className="font-semibold text-[14px] text-[var(--text-primary)]">Start tracking your progress</p>
                <p className="text-[13px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  Complete your first session to see your scores, streak, and improvement over time.
                </p>
                <Link href="/simulation"
                  className="inline-flex items-center gap-1 mt-3 text-[13px] font-semibold text-[#a5b4fc]">
                  Begin now <ChevronRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
