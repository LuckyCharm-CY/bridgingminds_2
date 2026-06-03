'use client'
import { useMemo } from 'react'
import type { EmotionSnapshot, EmotionLabel } from '@/types'

interface Props {
  snapshots: EmotionSnapshot[]
  durationSeconds?: number
}

const TRACKED: EmotionLabel[] = ['confident', 'nervous', 'happy', 'neutral']
const COLORS: Record<EmotionLabel, string> = {
  confident: '#818cf8',
  nervous:   '#f59e0b',
  happy:     '#fbbf24',
  neutral:   '#64748b',
  sad:       '#60a5fa',
  angry:     '#f87171',
  fearful:   '#c084fc',
  disgusted: '#6ee7b7',
  surprised: '#fb923c',
}

const W = 400
const H = 80
const PAD = { top: 8, bottom: 20, left: 32, right: 8 }

export default function EmotionTimeline({ snapshots }: Props) {
  const lines = useMemo(() => {
    if (snapshots.length < 2) return []
    return TRACKED.map((label) => {
      const points = snapshots.map((s, i) => {
        const x = PAD.left + (i / (snapshots.length - 1)) * (W - PAD.left - PAD.right)
        const v = s.scores[label] ?? 0
        const y = PAD.top + (1 - v) * (H - PAD.top - PAD.bottom)
        return `${x},${y}`
      })
      return { label, d: 'M ' + points.join(' L '), color: COLORS[label] }
    })
  }, [snapshots])

  // Summary stats
  const avgConfidence = useMemo(() => {
    if (!snapshots.length) return 0
    return Math.round(snapshots.reduce((a, s) => a + (s.scores.confident ?? 0), 0) / snapshots.length * 100)
  }, [snapshots])

  const avgNervousness = useMemo(() => {
    if (!snapshots.length) return 0
    return Math.round(snapshots.reduce((a, s) => a + (s.scores.nervous ?? 0) + (s.scores.fearful ?? 0) * 0.5, 0) / snapshots.length * 100)
  }, [snapshots])

  const dominantEmotion = useMemo(() => {
    if (!snapshots.length) return 'neutral'
    const counts: Partial<Record<EmotionLabel, number>> = {}
    for (const s of snapshots) {
      counts[s.dominant] = (counts[s.dominant] ?? 0) + 1
    }
    return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'neutral') as EmotionLabel
  }, [snapshots])

  if (snapshots.length < 5) return null

  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold mb-4">Emotion Journey</p>

      {/* SVG timeline */}
      <div className="mb-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((v) => {
            const y = PAD.top + (1 - v) * (H - PAD.top - PAD.bottom)
            return (
              <g key={v}>
                <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth={1} />
                <text x={PAD.left - 4} y={y + 3} textAnchor="end" fill="rgba(255,255,255,0.25)" fontSize={8}>
                  {Math.round(v * 100)}
                </text>
              </g>
            )
          })}
          {/* Emotion lines */}
          {lines.map(({ label, d, color }) => (
            <path key={label} d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4">
        {TRACKED.map((label) => (
          <div key={label} className="flex items-center gap-1.5 text-xs text-gray-400">
            <div className="w-2.5 h-0.5 rounded" style={{ background: COLORS[label] }} />
            <span className="capitalize">{label}</span>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white/[0.03] rounded-xl p-3 text-center">
          <div className="text-lg font-bold" style={{ color: COLORS.confident }}>{avgConfidence}%</div>
          <div className="text-xs text-gray-500 mt-0.5">Avg Confidence</div>
        </div>
        <div className="bg-white/[0.03] rounded-xl p-3 text-center">
          <div className="text-lg font-bold" style={{ color: COLORS.nervous }}>{avgNervousness}%</div>
          <div className="text-xs text-gray-500 mt-0.5">Nervousness</div>
        </div>
        <div className="bg-white/[0.03] rounded-xl p-3 text-center">
          <div className="text-lg font-bold text-white capitalize">{dominantEmotion}</div>
          <div className="text-xs text-gray-500 mt-0.5">Dominant</div>
        </div>
      </div>
    </div>
  )
}
