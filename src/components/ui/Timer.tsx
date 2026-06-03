'use client'
import { useEffect, useState, useCallback } from 'react'
import { cn, formatSeconds } from '@/lib/utils'

interface TimerProps {
  durationSeconds: number
  onComplete?: () => void
  autoStart?: boolean
  className?: string
}

export default function Timer({ durationSeconds, onComplete, autoStart = false, className }: TimerProps) {
  const [remaining, setRemaining] = useState(durationSeconds)
  const [running, setRunning] = useState(autoStart)

  const start = useCallback(() => setRunning(true), [])
  const pause = useCallback(() => setRunning(false), [])
  const reset = useCallback(() => { setRemaining(durationSeconds); setRunning(false) }, [durationSeconds])

  useEffect(() => {
    if (!running) return
    if (remaining <= 0) {
      setRunning(false)
      onComplete?.()
      return
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => clearTimeout(id)
  }, [running, remaining, onComplete])

  const pct = (remaining / durationSeconds) * 100
  const urgent = remaining <= 30

  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <div className={cn(
        'text-6xl font-mono font-bold tabular-nums transition-colors',
        urgent ? 'text-red-400 animate-pulse' : 'text-white'
      )}>
        {formatSeconds(remaining)}
      </div>
      <div className="w-48 h-2 bg-surface-border rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-1000', urgent ? 'bg-red-500' : 'bg-brand-500')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex gap-2">
        {!running && remaining > 0 && (
          <button onClick={start} className="px-4 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors">
            {remaining === durationSeconds ? 'Start' : 'Resume'}
          </button>
        )}
        {running && (
          <button onClick={pause} className="px-4 py-1.5 bg-surface-card border border-surface-border hover:bg-surface-elevated text-white rounded-lg text-sm font-medium transition-colors">
            Pause
          </button>
        )}
        <button onClick={reset} className="px-4 py-1.5 bg-surface-card border border-surface-border hover:bg-surface-elevated text-gray-400 rounded-lg text-sm font-medium transition-colors">
          Reset
        </button>
      </div>
    </div>
  )
}
