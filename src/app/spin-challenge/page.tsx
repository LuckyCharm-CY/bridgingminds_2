'use client'
import { useState, useEffect } from 'react'
import TopicSpin from '@/components/spin-challenge/TopicSpin'
import ChallengeTimer from '@/components/spin-challenge/ChallengeTimer'
import FeedbackPanel from '@/components/simulation/FeedbackPanel'
import { Loader2, Zap, Flame, Target, Award } from 'lucide-react'
import type { SpinTopic, SpeechScore, EmotionSnapshot } from '@/types'
import { loadStats, saveSession, getAvgScore } from '@/lib/stats'

type Phase = 'spin' | 'speaking' | 'scoring' | 'feedback'

const TIPS = [
  'Lead with your position. Don\'t ease into it.',
  'Use the rule of three. Three points, clean close.',
  'Pause with intention. Silence hits harder than filler.',
  'End with one line that sticks.',
  'Speak to one person, not a crowd.',
  'Slow down 10%. Confidence sounds unhurried.',
]

export default function SpinChallengePage() {
  const [phase, setPhase] = useState<Phase>('spin')
  const [topic, setTopic] = useState<SpinTopic | null>(null)
  const [score, setScore] = useState<SpeechScore | null>(null)
  const [emotionSnapshots, setEmotionSnapshots] = useState<EmotionSnapshot[]>([])
  const [streak, setStreak] = useState(0)
  const [avgScore, setAvgScore] = useState(0)
  const [best, setBest] = useState(0)
  const [tip, setTip] = useState('')

  useEffect(() => {
    const s = loadStats()
    setStreak(s.streakDays)
    setAvgScore(getAvgScore(s))
    setBest(s.bestScore)
    setTip(TIPS[Math.floor(Math.random() * TIPS.length)])
  }, [])

  const handleStart = (t: SpinTopic) => { setTopic(t); setPhase('speaking') }

  const handleComplete = async (transcript: string, durationSec: number, snapshots: EmotionSnapshot[] = []) => {
    setEmotionSnapshots(snapshots)
    setPhase('scoring')
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, isSpinChallenge: true }),
      })
      const json = await res.json()
      if (json.data) {
        setScore(json.data)
        saveSession(json.data.overall, durationSec / 60)
        const updated = loadStats()
        setStreak(updated.streakDays)
        setBest(updated.bestScore)
      }
    } finally {
      setPhase('feedback')
    }
  }

  const handleRestart = () => { setScore(null); setTopic(null); setPhase('spin') }

  return (
    <div className="relative min-h-screen">
      <div className="absolute inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(ellipse at 80% -20%, rgba(255,159,10,0.05) 0%, transparent 60%)' }} />

      <div className="relative z-10 max-w-xl mx-auto px-5 pt-[72px] pb-32 md:pb-12 space-y-6">

        {phase === 'spin' && (
          <>
            <div className="animate-in space-y-2 pt-2">
              <div className="badge badge-warning inline-flex">
                <Zap size={10} strokeWidth={2.5} />
                Daily Challenge
              </div>
              <h1 className="font-display text-title1 text-[var(--text-primary)] leading-tight">
                Spin a topic.<br />
                <span className="gradient-text">Speak. Improve.</span>
              </h1>
              <p className="text-[var(--text-secondary)] text-[14px]">
                30 seconds to think. 1 minute to deliver.
              </p>
            </div>

            {/* Stats */}
            <div className="animate-in-d1 grid grid-cols-3 gap-2.5">
              {[
                { icon: Flame,  label: 'Streak',    value: streak,        color: 'var(--warning)' },
                { icon: Target, label: 'Avg score',  value: avgScore || '—', color: 'var(--accent)' },
                { icon: Award,  label: 'Best',       value: best || '—',    color: '#c084fc' },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="glass-card rounded-[16px] p-4 text-center">
                  <Icon size={13} style={{ color }} className="mx-auto mb-2" strokeWidth={2} />
                  <div className="font-display font-bold text-[18px] text-[var(--text-primary)] tabular-nums">{value}</div>
                  <div className="text-[10px] font-medium text-[var(--text-tertiary)] mt-0.5">{label}</div>
                </div>
              ))}
            </div>

            {/* Spinner */}
            <div className="animate-in-d2">
              <TopicSpin onStart={handleStart} />
            </div>

            {/* Tip */}
            {tip && (
              <div className="animate-in-d3 glass-card rounded-[18px] p-4">
                <div className="flex items-start gap-3">
                  <div className="icon-container icon-sm bg-[var(--accent-muted)] flex-shrink-0">
                    <Target size={14} className="text-[#a5b4fc]" strokeWidth={2} />
                  </div>
                  <div>
                    <p className="text-caption2 text-[var(--accent)] tracking-[0.06em] mb-1">TIP</p>
                    <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{tip}</p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {phase === 'speaking' && topic && (
          <div className="animate-in">
            <ChallengeTimer topic={topic} onComplete={handleComplete} />
          </div>
        )}

        {phase === 'scoring' && (
          <div className="flex flex-col items-center gap-5 py-28 animate-in">
            <div className="relative">
              <div className="w-14 h-14 rounded-full border border-[var(--border-base)] flex items-center justify-center">
                <Loader2 size={22} className="text-[var(--accent)] animate-spin" strokeWidth={1.5} />
              </div>
            </div>
            <div className="text-center">
              <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">Analysing…</p>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1">Reviewing your delivery</p>
            </div>
          </div>
        )}

        {phase === 'feedback' && (
          <div className="animate-in space-y-4">
            <div>
              <p className="font-display font-bold text-[20px] text-[var(--text-primary)]">Challenge complete</p>
              {topic && (
                <p className="text-[13px] text-[var(--text-tertiary)] mt-0.5 truncate">"{topic.text}"</p>
              )}
            </div>
            {score ? (
              <FeedbackPanel score={score} emotionSnapshots={emotionSnapshots} onRestart={handleRestart} />
            ) : (
              <div className="glass-card rounded-[20px] p-8 text-center space-y-4">
                <p className="text-[var(--text-secondary)] text-[15px]">
                  Scoring isn't available right now — check your Anthropic API credits.
                </p>
                <button onClick={handleRestart} className="btn btn-glass btn-sm inline-flex">
                  Try again
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
