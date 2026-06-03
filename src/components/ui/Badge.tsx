import { cn } from '@/lib/utils'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info'
  className?: string
}

const variants = {
  default: 'bg-surface-border text-gray-300',
  success: 'bg-green-900/40 text-green-400 border border-green-800/50',
  warning: 'bg-yellow-900/40 text-yellow-400 border border-yellow-800/50',
  danger: 'bg-red-900/40 text-red-400 border border-red-800/50',
  info: 'bg-brand-900/40 text-brand-100 border border-brand-700/50',
}

export default function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', variants[variant], className)}>
      {children}
    </span>
  )
}
