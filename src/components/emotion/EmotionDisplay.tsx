'use client'
import { useEffect, useState } from 'react'
import { SmilePlus, Frown, Angry, Heart, HelpCircle, Meh } from 'lucide-react'
import type { EmotionLabel } from '@/types'

const EMOTION_CONFIG: Record<EmotionLabel, { icon: typeof Meh; color: string; label: string; bg: string }> = {
  neutral:   { icon: Meh,       color: '#94a3b8', label: 'Neutral',    bg: 'rgba(148,163,184,0.1)' },
  happy:     { icon: SmilePlus, color: '#fbbf24', label: 'Positive',   bg: 'rgba(251,191,36,0.1)'  },
  sad:       { icon: Frown,     color: '#60a5fa', label: 'Sad',        bg: 'rgba(96,165,250,0.1)'  },
  angry:     { icon: Angry,     color: '#f87171', label: 'Tense',      bg: 'rgba(248,113,113,0.1)' },
  fearful:   { icon: HelpCircle,color: '#c084fc', label: 'Nervous',    bg: 'rgba(192,132,252,0.1)' },
  disgusted: { icon: Frown,     color: '#6ee7b7', label: 'Disengaged', bg: 'rgba(110,231,183,0.1)' },
  surprised: { icon: HelpCircle,color: '#fb923c', label: 'Surprised',  bg: 'rgba(251,146,60,0.1)'  },
  confident: { icon: SmilePlus, color: '#818cf8', label: 'Confident',  bg: 'rgba(129,140,248,0.1)' },
  nervous:   { icon: HelpCircle,color: '#f59e0b', label: 'Nervous',    bg: 'rgba(245,158,11,0.1)'  },
}

export default function EmotionDisplay({ isActive }: { isActive: boolean }) {
  const [emotion, setEmotion] = useState<EmotionLabel>('neutral')
  const [confidence, setConfidence] = useState(72)

  useEffect(() => {
    if (!isActive) return
    const id = setInterval(async () => {
      try {
        const res = await fetch('/api/emotion', { method: 'POST', body: JSON.stringify({}), headers: { 'Content-Type': 'application/json' } })
        const json = await res.json()
        if (json.data?.snapshot?.dominant) {
          setEmotion(json.data.snapshot.dominant)
          setConfidence(Math.round((json.data.snapshot.scores[json.data.snapshot.dominant] ?? 0.5) * 100))
        }
      } catch {}
    }, 2000)
    return () => clearInterval(id)
  }, [isActive])

  const cfg = EMOTION_CONFIG[emotion]
  const Icon = cfg.icon

  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] border transition-all duration-500"
      style={{ background: cfg.bg, borderColor: cfg.color + '30', color: cfg.color }}
    >
      <Icon size={12} strokeWidth={2} />
      <span className="text-[11px] font-semibold">{cfg.label}</span>
      {confidence > 0 && (
        <span className="text-[10px] opacity-60">{confidence}%</span>
      )}
    </div>
  )
}
