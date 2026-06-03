'use client'
import { useEffect, useState } from 'react'
import { Trophy } from 'lucide-react'
import type { LeaderboardEntry } from '@/types'

const RANK_COLORS = ['#FFD60A', '#98989E', '#D4834A']

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  useEffect(() => {
    fetch('/api/debate/leaderboard').then((r) => r.json()).then((j) => setEntries(j.data ?? []))
  }, [])

  return (
    <div className="glass-card rounded-[20px] p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <Trophy size={16} className="text-[var(--warning)]" strokeWidth={2} />
        <h3 className="font-display font-bold text-[15px] text-[var(--text-primary)]">Leaderboard</h3>
      </div>
      <div className="space-y-2">
        {entries.map((e) => (
          <div key={e.userId}
            className="flex items-center gap-3 p-3 rounded-[14px] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] transition-colors">
            <span
              className="text-[13px] font-black w-5 text-center flex-shrink-0 tabular-nums"
              style={{ color: RANK_COLORS[e.rank - 1] ?? 'var(--text-quaternary)' }}
            >
              {e.rank}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">{e.username}</p>
              <p className="text-[11px] text-[var(--text-tertiary)] font-medium">
                {e.debates} debates · {e.winRate}% wins
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-[14px] font-bold text-[var(--text-primary)] tabular-nums">{e.totalScore.toLocaleString()}</p>
              <p className="text-[10px] text-[var(--text-tertiary)] font-medium">avg {e.avgScore}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
