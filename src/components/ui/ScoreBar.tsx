'use client'
import { cn } from '@/lib/utils'

interface ScoreBarProps {
  label: string
  value: number
  className?: string
}

export default function ScoreBar({ label, value, className }: ScoreBarProps) {
  const color =
    value >= 80 ? 'bg-green-500' :
    value >= 60 ? 'bg-yellow-500' :
    value >= 40 ? 'bg-orange-500' : 'bg-red-500'

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">{label}</span>
        <span className="font-semibold text-white">{value}</span>
      </div>
      <div className="h-2 bg-surface-border rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-700', color)}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}
