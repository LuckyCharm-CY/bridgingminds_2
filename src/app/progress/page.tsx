'use client'
import { useEffect, useState } from 'react'
import { loadStats, getAvgScore, type AppStats } from '@/lib/stats'
import { Flame, Award, Clock, Target, TrendingUp, Mic } from 'lucide-react'
import Link from 'next/link'

function Sparkline({ scores }: { scores: number[] }) {
  if (scores.length < 2) return <span className="text-[11px] text-[var(--text-quaternary)]">No data</span>
  const W = 96, H = 26, P = 2
  const max = Math.max(...scores, 1)
  const pts = scores.map((v, i) => {
    const x = P + (i / (scores.length - 1)) * (W - P * 2)
    const y = H - P - (v / max) * (H - P * 2)
    return `${x},${y}`
  })
  const last = pts[pts.length - 1].split(',').map(Number)
  return (
    <svg width={W} height={H}>
      <polyline points={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
      <circle cx={last[0]} cy={last[1]} r={2.5} fill="var(--accent)" />
    </svg>
  )
}

const TIERS = [
  { label: 'Rookie',     min: 0,  icon: Mic,         color: 'var(--text-tertiary)' },
  { label: 'Practioner', min: 5,  icon: Target,       color: 'var(--success)'      },
  { label: 'Speaker',    min: 15, icon: TrendingUp,   color: '#60a5fa'             },
  { label: 'Orator',     min: 30, icon: Award,        color: '#c084fc'             },
  { label: 'Master',     min: 60, icon: Award,        color: 'var(--warning)'      },
]

function getTier(n: number) {
  return [...TIERS].reverse().find((t) => n >= t.min) ?? TIERS[0]
}

export default function ProgressPage() {
  const [stats, setStats] = useState<AppStats | null>(null)
  useEffect(() => { setStats(loadStats()) }, [])
  if (!stats) return null

  const avg = getAvgScore(stats)
  const tier = getTier(stats.totalSessions)
  const nextTier = TIERS.find((t) => t.min > stats.totalSessions)
  const tierPct = nextTier
    ? ((stats.totalSessions - tier.min) / (nextTier.min - tier.min)) * 100
    : 100

  const TierIcon = tier.icon

  return (
    <div className="relative min-h-screen">
      <div className="absolute inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(ellipse at 30% -20%, rgba(108,111,253,0.06) 0%, transparent 60%)' }} />

      <div className="relative z-10 max-w-xl mx-auto px-5 pt-[72px] pb-32 md:pb-12 space-y-5">
        <div className="animate-in">
          <h1 className="font-display text-title1 text-[var(--text-primary)]">Progress</h1>
          <p className="text-[var(--text-secondary)] text-[14px] mt-1">Every session moves the needle.</p>
        </div>

        {/* Rank card */}
        <div className="animate-in-d1 glass-elevated rounded-[22px] p-6">
          <div className="flex items-center gap-4 mb-5">
            <div className="icon-container icon-lg bg-[var(--accent-muted)]" style={{ borderColor: 'var(--accent-border)', border: '1px solid' }}>
              <TierIcon size={22} style={{ color: tier.color }} strokeWidth={1.8} />
            </div>
            <div className="flex-1">
              <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em]">CURRENT RANK</p>
              <p className="font-display font-black text-[24px] mt-0.5" style={{ color: tier.color }}>{tier.label}</p>
              {nextTier && (
                <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">
                  {nextTier.min - stats.totalSessions} sessions to{' '}
                  <span className="text-[var(--text-secondary)] font-medium">{nextTier.label}</span>
                </p>
              )}
            </div>
            <Sparkline scores={stats.recentScores} />
          </div>

          {nextTier && (
            <div>
              <div className="flex justify-between text-[10px] text-[var(--text-quaternary)] mb-1.5">
                <span>{tier.label}</span><span>{nextTier.label}</span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, tierPct)}%`,
                    background: 'linear-gradient(90deg, var(--accent), #c084fc)',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Stats 2×2 */}
        <div className="animate-in-d2 grid grid-cols-2 gap-2.5">
          {[
            { icon: Target,     label: 'Sessions',       value: stats.totalSessions,        color: 'var(--accent)' },
            { icon: Award,      label: 'Best score',     value: stats.bestScore || '—',     color: 'var(--warning)' },
            { icon: Flame,      label: 'Day streak',     value: stats.streakDays,            color: 'var(--warning)' },
            { icon: Clock,      label: 'Mins practiced', value: stats.totalMinutes,          color: '#60a5fa' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="glass-card rounded-[18px] p-4">
              <Icon size={14} style={{ color }} strokeWidth={2} className="mb-2.5" />
              <div className="font-display font-bold text-[22px] text-[var(--text-primary)] tabular-nums leading-none">{value}</div>
              <div className="text-[11px] font-medium text-[var(--text-tertiary)] mt-1.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Score bars */}
        {stats.recentScores.length > 0 && (
          <div className="animate-in-d3 glass-card rounded-[20px] p-5">
            <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em] mb-4">RECENT SCORES</p>
            <div className="flex items-end gap-1.5" style={{ height: 48 }}>
              {stats.recentScores.map((s, i) => {
                const color = s >= 80 ? 'var(--success)' : s >= 60 ? 'var(--accent)' : s >= 40 ? 'var(--warning)' : 'var(--error)'
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full rounded-[3px]" style={{ height: Math.max(4, (s / 100) * 40), background: color, opacity: 0.75 }} />
                    <span className="text-[9px] font-medium text-[var(--text-quaternary)]">{s}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Empty state */}
        {stats.totalSessions === 0 && (
          <div className="animate-in-d3 glass-card rounded-[22px] p-8 text-center border border-dashed border-[var(--border-subtle)]">
            <div className="icon-container icon-xl mx-auto bg-[var(--surface-2)] mb-4">
              <Mic size={24} className="text-[var(--text-tertiary)]" strokeWidth={1.5} />
            </div>
            <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">Nothing yet</p>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 mb-6 leading-relaxed">
              Complete your first session to start tracking your progress and unlock your rank.
            </p>
            <Link href="/simulation" className="btn btn-primary inline-flex">
              Start practicing
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
