'use client'
import { useState } from 'react'
import ScenarioSelector from '@/components/simulation/ScenarioSelector'
import LiveSpeaking from '@/components/simulation/LiveSpeaking'
import FeedbackPanel from '@/components/simulation/FeedbackPanel'
import { Loader2, Briefcase, Flame, GraduationCap, Swords, Users, Presentation } from 'lucide-react'
import type { ScenarioType, Difficulty, SpeechScore, EmotionSnapshot } from '@/types'
import { saveSession } from '@/lib/stats'

type Phase = 'select' | 'speaking' | 'scoring' | 'feedback'

const SCENARIO_META: Record<ScenarioType, { label: string; icon: typeof Briefcase }> = {
  job_interview:        { label: 'Job Interview', icon: Briefcase     },
  angry_customer:       { label: 'Hot Seat',      icon: Flame        },
  university_professor: { label: 'The Grilling',  icon: GraduationCap },
  debate_opponent:      { label: 'Debate',        icon: Swords       },
  networking:           { label: 'Networking',    icon: Users        },
  presentation:         { label: 'Pitch It',      icon: Presentation },
}

export default function SimulationPage() {
  const [phase, setPhase] = useState<Phase>('select')
  const [scenarioType, setScenarioType] = useState<ScenarioType>('job_interview')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [score, setScore] = useState<SpeechScore | null>(null)
  const [emotionSnapshots, setEmotionSnapshots] = useState<EmotionSnapshot[]>([])
  const [startTime, setStartTime] = useState(0)

  const handleStart = (type: ScenarioType, diff: Difficulty) => {
    setScenarioType(type)
    setDifficulty(diff)
    setStartTime(Date.now())
    setPhase('speaking')
  }

  const handleEnd = async (transcript: string, snapshots: EmotionSnapshot[] = []) => {
    setEmotionSnapshots(snapshots)

    // Nothing was said — skip scoring entirely, go back to selection
    if (!transcript.trim()) {
      setPhase('select')
      return
    }

    setPhase('scoring')
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          scenarioType,
          durationMins: (Date.now() - startTime) / 60000,
        }),
      })
      const json = await res.json()
      if (json.data) {
        setScore(json.data)
        saveSession(json.data.overall, (Date.now() - startTime) / 60000)
      }
    } finally {
      setPhase('feedback')
    }
  }

  const meta = SCENARIO_META[scenarioType]

  return (
    <div className="relative min-h-screen">
      <div className="absolute inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(ellipse at 20% -10%, rgba(108,111,253,0.07) 0%, transparent 60%)' }} />

      <div className="relative z-10 max-w-2xl mx-auto px-5 pt-[72px] pb-32 md:pb-12">

        {phase === 'select' && (
          <>
            <div className="mb-7 animate-fade-up">
              <h1 className="text-3xl font-bold text-white tracking-tight">Pick a mode.</h1>
              <p className="text-gray-500 text-sm mt-1">Choose your scenario, set the difficulty, go.</p>
            </div>
            <ScenarioSelector onStart={handleStart} />
          </>
        )}

        {phase === 'speaking' && (
          <div className="space-y-5 animate-in">
            <div className="flex items-center gap-3 pb-4" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <div className="icon-container icon-sm bg-[var(--accent-muted)]">
                <meta.icon size={15} className="text-[#a5b4fc]" strokeWidth={2} />
              </div>
              <div className="flex-1">
                <p className="font-display font-bold text-[14px] text-[var(--text-primary)]">{meta.label}</p>
                <p className="text-[12px] text-[var(--text-tertiary)] capitalize">{difficulty} difficulty</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--error)' }} />
                <span className="text-[11px] font-medium" style={{ color: 'var(--error)' }}>Live</span>
              </div>
            </div>
            <LiveSpeaking scenarioType={scenarioType} difficulty={difficulty} onEnd={handleEnd} />
          </div>
        )}

        {phase === 'scoring' && (
          <div className="flex flex-col items-center gap-5 py-28 animate-in">
            <div className="w-14 h-14 rounded-full border border-[var(--border-base)] flex items-center justify-center">
              <Loader2 size={22} className="text-[var(--accent)] animate-spin" strokeWidth={1.5} />
            </div>
            <div className="text-center">
              <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">Analysing…</p>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1">Scoring your performance</p>
            </div>
          </div>
        )}

        {phase === 'feedback' && score && (
          <div className="animate-in">
            <div className="flex items-center gap-3 mb-6">
              <div className="icon-container icon-sm bg-[var(--accent-muted)]">
                <meta.icon size={15} className="text-[#a5b4fc]" strokeWidth={2} />
              </div>
              <div>
                <p className="font-display font-bold text-[14px] text-[var(--text-primary)]">{meta.label}</p>
                <p className="text-[12px] text-[var(--text-tertiary)]">Session complete</p>
              </div>
            </div>
            <FeedbackPanel
              score={score}
              emotionSnapshots={emotionSnapshots}
              onRestart={() => { setScore(null); setPhase('select') }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
