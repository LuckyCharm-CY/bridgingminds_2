'use client'
import { useState, useCallback } from 'react'
import { RefreshCw, ArrowRight, MessageSquare } from 'lucide-react'
import type { SpinTopic, Difficulty } from '@/types'
import { cn } from '@/lib/utils'

const TOPICS: SpinTopic[] = [
  { id: '1',  text: 'Should AI replace human teachers?',             category: 'opinion',    difficulty: 'medium' },
  { id: '2',  text: 'Describe your ideal city in 2050',              category: 'creative',   difficulty: 'easy'   },
  { id: '3',  text: 'Convince someone to start exercising today',    category: 'persuasion', difficulty: 'medium' },
  { id: '4',  text: 'Is social media destroying real connection?',   category: 'opinion',    difficulty: 'medium' },
  { id: '5',  text: 'What skill will define success in 10 years?',   category: 'opinion',    difficulty: 'easy'   },
  { id: '6',  text: 'Argue that failure is more valuable than success', category: 'persuasion', difficulty: 'hard' },
  { id: '7',  text: 'The world needs more boredom',                  category: 'opinion',    difficulty: 'hard'   },
  { id: '8',  text: 'Describe a problem you solved this week',       category: 'personal',   difficulty: 'easy'   },
  { id: '9',  text: 'Why everyone should learn a second language',   category: 'persuasion', difficulty: 'medium' },
  { id: '10', text: 'Is remote work the future or a mistake?',       category: 'opinion',    difficulty: 'medium' },
  { id: '11', text: 'Convince me to quit my job and start a business', category: 'persuasion', difficulty: 'hard' },
  { id: '12', text: 'The most important invention of the last 50 years', category: 'factual', difficulty: 'medium' },
  { id: '13', text: 'Should governments ban social media for under-18s?', category: 'opinion', difficulty: 'hard' },
  { id: '14', text: 'What makes a great leader?',                    category: 'opinion',    difficulty: 'easy'   },
  { id: '15', text: 'Is honesty always the best policy?',            category: 'persuasion', difficulty: 'medium' },
]

const DIFF_BADGE: Record<Difficulty, { label: string; className: string }> = {
  easy:   { label: 'Easy',   className: 'badge-success' },
  medium: { label: 'Medium', className: 'badge-warning' },
  hard:   { label: 'Hard',   className: 'badge-error'   },
}

const CAT_BADGE: Record<string, string> = {
  opinion:    'badge-accent',
  persuasion: 'badge-warning',
  creative:   'badge-success',
  factual:    'badge-neutral',
  personal:   'badge-accent',
}

export default function TopicSpin({ onStart }: { onStart: (topic: SpinTopic) => void }) {
  const [topic, setTopic] = useState<SpinTopic | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [spinCount, setSpinCount] = useState(0)

  const spin = useCallback(() => {
    setSpinning(true)
    setTopic(null)
    setSpinCount((c) => c + 1)
    let count = 0
    const interval = setInterval(() => {
      setTopic(TOPICS[Math.floor(Math.random() * TOPICS.length)])
      count++
      if (count >= 14) {
        clearInterval(interval)
        setTopic(TOPICS[Math.floor(Math.random() * TOPICS.length)])
        setSpinning(false)
      }
    }, 70)
  }, [])

  const diffBadge = topic ? DIFF_BADGE[topic.difficulty] : null
  const catBadge = topic ? CAT_BADGE[topic.category] ?? 'badge-neutral' : null

  return (
    <div className="space-y-4">
      {/* Topic card */}
      <div className={cn(
        'glass-elevated rounded-[20px] p-6 min-h-[160px] flex flex-col justify-center text-center transition-all duration-300',
        topic && !spinning ? 'border-[var(--accent-border)]' : 'border-[var(--border-subtle)]'
      )}>
        {spinning ? (
          <div className="space-y-2 animate-pulse">
            <div className="skeleton h-3 w-1/3 mx-auto" />
            <div className="skeleton h-5 w-4/5 mx-auto" />
            <div className="skeleton h-5 w-3/5 mx-auto" />
          </div>
        ) : topic ? (
          <div className="space-y-3 animate-in">
            <div className="flex justify-center gap-2">
              {catBadge && <span className={`badge ${catBadge}`}>{topic.category}</span>}
              {diffBadge && <span className={`badge ${diffBadge.className}`}>{diffBadge.label}</span>}
            </div>
            <p className="font-display font-bold text-[18px] text-[var(--text-primary)] leading-snug">
              "{topic.text}"
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-[var(--text-tertiary)]">
            <div className="icon-container icon-lg bg-[var(--surface-2)]">
              <MessageSquare size={22} strokeWidth={1.5} />
            </div>
            <p className="text-[14px] font-medium">Tap spin to get your topic</p>
          </div>
        )}
      </div>

      {/* Buttons */}
      <div className="flex gap-2.5">
        <button
          onClick={spin}
          disabled={spinning}
          className={cn(
            'btn btn-glass flex-1',
            spinning && 'opacity-50 cursor-wait'
          )}
        >
          <RefreshCw size={15} strokeWidth={2} className={spinning ? 'animate-spin' : ''} />
          {spinCount === 0 ? 'Spin' : spinning ? 'Spinning…' : 'Spin again'}
        </button>

        {topic && !spinning && (
          <button
            onClick={() => onStart(topic)}
            className="btn btn-primary flex-1"
          >
            Start <ArrowRight size={15} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  )
}
