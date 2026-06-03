'use client'
import { useEffect, useState } from 'react'
import type { SpeechScore, EmotionSnapshot } from '@/types'
import { RotateCcw, MessageSquare, Zap, Heart, Filter, Award, FileText, Lightbulb, CheckCircle2 } from 'lucide-react'
import EmotionTimeline from '@/components/emotion/EmotionTimeline'

interface Props {
  score: SpeechScore
  emotionSnapshots?: EmotionSnapshot[]
  onRestart: () => void
}

// SVG Circular progress ring — Apple Fitness style
function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const [animated, setAnimated] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setAnimated(score), 150)
    return () => clearTimeout(t)
  }, [score])

  const r = (size / 2) - 8
  const circumference = 2 * Math.PI * r
  const progress = (animated / 100) * circumference
  const color = score >= 80 ? '#32D74B' : score >= 60 ? '#6C6FFD' : score >= 40 ? '#FF9F0A' : '#FF453A'

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute">
        {/* Track */}
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={7}
        />
        {/* Fill */}
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={color}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
            transition: 'stroke-dashoffset 1.1s cubic-bezier(0.25,0.46,0.45,0.94)',
            filter: `drop-shadow(0 0 6px ${color}80)`,
          }}
        />
      </svg>
      {/* Center text */}
      <div className="relative flex flex-col items-center">
        <span
          className="font-display font-black tabular-nums score-reveal"
          style={{ fontSize: size * 0.27, lineHeight: 1, color }}
        >
          {score}
        </span>
        <span className="text-[10px] font-semibold text-[var(--text-tertiary)] mt-0.5">/ 100</span>
      </div>
    </div>
  )
}

function DimRow({ label, value, icon: Icon, delay }: {
  label: string; value: number; icon: typeof MessageSquare; delay: number
}) {
  const [width, setWidth] = useState(0)
  useEffect(() => { const t = setTimeout(() => setWidth(value), delay); return () => clearTimeout(t) }, [value, delay])
  const color = value >= 80 ? '#32D74B' : value >= 60 ? '#6C6FFD' : value >= 40 ? '#FF9F0A' : '#FF453A'
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon size={12} className="text-[var(--text-tertiary)]" strokeWidth={1.8} />
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">{label}</span>
        </div>
        <span className="text-[13px] font-bold tabular-nums" style={{ color }}>{value}</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  )
}

function getGradeLabel(score: number) {
  if (score >= 90) return 'Outstanding'
  if (score >= 80) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 55) return 'Average'
  if (score >= 40) return 'Needs work'
  return 'Keep going'
}

export default function FeedbackPanel({ score, emotionSnapshots = [], onRestart }: Props) {
  const gradeLabel = getGradeLabel(score.overall)
  const accentColor = score.overall >= 80 ? '#32D74B' : score.overall >= 60 ? '#6C6FFD' : score.overall >= 40 ? '#FF9F0A' : '#FF453A'

  return (
    <div className="space-y-4 animate-in">

      {/* ── Score hero ────────────────────────────────────── */}
      <div
        className="glass-elevated rounded-[24px] p-7 text-center"
        style={{ borderColor: `${accentColor}20` }}
      >
        <div className="flex justify-center mb-4">
          <ScoreRing score={score.overall} size={120} />
        </div>
        <p className="font-display font-bold text-[20px] text-[var(--text-primary)]">{gradeLabel}</p>
        <p className="text-[14px] text-[var(--text-secondary)] mt-4 max-w-xs mx-auto leading-relaxed">
          {score.feedback}
        </p>
      </div>

      {/* ── Breakdown ─────────────────────────────────────── */}
      <div className="glass-card rounded-[20px] p-5 space-y-5">
        <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em]">BREAKDOWN</p>
        <DimRow label="Clarity"       value={score.clarity}       icon={MessageSquare} delay={200} />
        <DimRow label="Confidence"    value={score.confidence}    icon={Zap}           delay={300} />
        <DimRow label="Persuasion"    value={score.persuasion}    icon={Award}         delay={400} />
        <DimRow label="Tone"          value={score.emotionalTone} icon={Heart}         delay={500} />
        <DimRow label="Filler-free"   value={score.fillerWords}   icon={Filter}        delay={600} />
      </div>

      {/* ── Stats ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          { label: 'Words', value: score.wordCount.toLocaleString() },
          { label: 'WPM',   value: score.wordsPerMinute },
        ].map(({ label, value }) => (
          <div key={label} className="glass-card rounded-[18px] p-4 text-center">
            <div className="font-display font-bold text-[22px] text-[var(--text-primary)] tabular-nums">{value}</div>
            <div className="text-[11px] font-medium text-[var(--text-tertiary)] mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* ── Filler words ──────────────────────────────────── */}
      {score.fillerWordsList.length > 0 && (
        <div className="glass-card rounded-[18px] p-4">
          <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em] mb-3">FILLERS DETECTED</p>
          <div className="flex flex-wrap gap-2">
            {score.fillerWordsList.map((w, i) => (
              <span key={i} className="badge badge-warning">"{w}"</span>
            ))}
          </div>
        </div>
      )}

      {/* ── Content summary (spin challenge only) ────────── */}
      {score.contentSummary && (
        <div
          className="rounded-[20px] p-5"
          style={{ background: 'var(--surface-1)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 mb-3">
            <div className="icon-container icon-sm bg-[var(--accent-muted)]">
              <FileText size={13} className="text-[#a5b4fc]" strokeWidth={2} />
            </div>
            <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em]">WHAT YOU COVERED</p>
          </div>
          <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">{score.contentSummary}</p>
        </div>
      )}

      {/* ── Suggestions (spin challenge only) ────────────── */}
      {score.suggestions && score.suggestions.length > 0 && (
        <div
          className="rounded-[20px] p-5"
          style={{ background: 'var(--surface-1)', border: '1px solid rgba(50,215,75,0.15)' }}
        >
          <div className="flex items-center gap-2.5 mb-4">
            <div className="icon-container icon-sm" style={{ background: 'var(--success-muted)' }}>
              <Lightbulb size={13} style={{ color: 'var(--success)' }} strokeWidth={2} />
            </div>
            <p className="text-caption2 tracking-[0.08em]" style={{ color: 'var(--success)' }}>
              WHAT YOU COULD HAVE MENTIONED
            </p>
          </div>
          <ul className="space-y-2.5">
            {score.suggestions.map((s, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2
                  size={14}
                  strokeWidth={1.8}
                  className="flex-shrink-0 mt-0.5"
                  style={{ color: 'var(--success)', opacity: 0.7 }}
                />
                <span className="text-[14px] text-[var(--text-secondary)] leading-relaxed">{s}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Emotion journey ───────────────────────────────── */}
      {emotionSnapshots.length >= 5 && (
        <EmotionTimeline snapshots={emotionSnapshots} />
      )}

      {/* ── CTA ───────────────────────────────────────────── */}
      <button onClick={onRestart} className="btn btn-primary btn-lg w-full">
        <RotateCcw size={15} strokeWidth={2} />
        Go again
      </button>
    </div>
  )
}
