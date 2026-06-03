import { cn } from '@/lib/utils'
import { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: boolean
}

export default function Card({ className, glow, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-surface-card border border-surface-border p-6',
        glow && 'shadow-lg shadow-brand-600/10',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
