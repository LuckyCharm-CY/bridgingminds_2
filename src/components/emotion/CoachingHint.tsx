'use client'
import { useEffect, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import type { EmotionLabel } from '@/types'

const HINTS: Record<string, { message: string }[]> = {
  nervous: [
    { message: 'Take a slow breath. Pace is your power — slow down slightly.' },
    { message: "You're rushing because you're nervous. One breath, then continue." },
    { message: 'Ground yourself. Steady voice signals authority, even when you feel unsure.' },
  ],
  fearful: [
    { message: 'The nervousness means you care — that\'s a strength. Own it.' },
    { message: 'Pick one point in the room. Steady gaze signals confidence.' },
  ],
  sad: [
    { message: 'Lift your chin slightly. Physical posture rewires your emotional state.' },
    { message: 'Find the energy in your argument — one point you genuinely believe.' },
  ],
  angry: [
    { message: 'Channel the passion, but steady the tone. Calm conviction persuades more.' },
  ],
  confident: [
    { message: "You're in the zone. Stay present — don't rush ahead." },
    { message: 'Great energy. Let pauses punctuate your strongest points.' },
  ],
  happy: [
    { message: 'Your warmth is showing. Make sure your key points land with weight too.' },
  ],
  neutral: [
    { message: 'Add vocal variety — go louder on key words, pause before the punchline.' },
    { message: 'Show conviction in your voice. Let emotion carry the argument.' },
  ],
}

export default function CoachingHint({ emotion, isActive }: { emotion: EmotionLabel; isActive: boolean }) {
  const [hint, setHint] = useState<string | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!isActive) { setVisible(false); return }

    const show = () => {
      const pool = HINTS[emotion] ?? HINTS.neutral
      setHint(pool[Math.floor(Math.random() * pool.length)].message)
      setVisible(true)
      setTimeout(() => setVisible(false), 5000)
    }

    show()
    const id = setInterval(show, 25000)
    return () => clearInterval(id)
  }, [emotion, isActive])

  if (!hint) return null

  return (
    <div
      className="overflow-hidden transition-all duration-400"
      style={{ maxHeight: visible ? 80 : 0, opacity: visible ? 1 : 0 }}
    >
      <div className="glass-card rounded-[14px] p-3 flex items-start gap-2.5">
        <div className="icon-container icon-sm bg-[var(--accent-muted)] flex-shrink-0">
          <Lightbulb size={12} className="text-[#a5b4fc]" strokeWidth={2} />
        </div>
        <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">{hint}</p>
      </div>
    </div>
  )
}
