'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import {
  LayoutGrid, Mic, Zap, Swords, Video, BarChart2, Flame, LogOut, LogIn, User
} from 'lucide-react'
import { loadStats } from '@/lib/stats'
import { useAuth } from '@/lib/auth/context'

const NAV = [
  { href: '/',               label: 'Home',    icon: LayoutGrid },
  { href: '/simulation',     label: 'Practice', icon: Mic       },
  { href: '/spin-challenge', label: 'Spin',    icon: Zap        },
  { href: '/debate-arena',   label: 'Debate',  icon: Swords     },
  { href: '/video-practice', label: 'Video',   icon: Video      },
  { href: '/progress',       label: 'Stats',   icon: BarChart2  },
]

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [streak, setStreak] = useState(0)
  const { user, signOut, loading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => { setStreak(loadStats().streakDays) }, [])

  const displayName = user?.user_metadata?.username ?? user?.email?.split('@')[0] ?? ''

  const handleSignOut = async () => {
    await signOut()
    router.replace('/login')
  }

  const UserMenu = () => (
    <div className="relative">
      <button
        onClick={() => setMenuOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:bg-[var(--surface-2)] transition-all text-[12px] font-medium text-[var(--text-secondary)]"
      >
        <div className="w-5 h-5 rounded-full bg-[var(--accent-muted)] flex items-center justify-center">
          <User size={10} className="text-[#a5b4fc]" strokeWidth={2} />
        </div>
        <span className="max-w-[100px] truncate">{displayName}</span>
      </button>
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 z-50 w-44 rounded-[14px] glass-elevated border border-[var(--border-base)] overflow-hidden py-1">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--error)] transition-colors"
            >
              <LogOut size={13} strokeWidth={2} />
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  )

  return (
    <>
      {/* ── Desktop top bar ─────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 h-14 hidden md:flex items-center px-5 glass-nav">
        <Link href="/" className="flex items-center gap-2.5 mr-8 flex-shrink-0 select-none">
          <div className="w-7 h-7 rounded-[8px] flex items-center justify-center bg-[var(--accent)]"
            style={{ boxShadow: '0 2px 10px rgba(108,111,253,0.4)' }}>
            <Mic size={13} className="text-white" strokeWidth={2.2} />
          </div>
          <span className="font-display font-bold text-[15px] text-[var(--text-primary)]">SpeakAI</span>
        </Link>

        <nav className="flex items-center gap-0.5 flex-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            return (
              <Link key={href} href={href} className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[13px] font-medium transition-all duration-150 select-none',
                active
                  ? 'bg-[var(--accent-muted)] text-[#a5b4fc]'
                  : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-[var(--surface-1)]'
              )}>
                <Icon size={13} strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2 flex-shrink-0">
          {streak > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[var(--warning-muted)] border border-[rgba(255,159,10,0.18)]">
              <Flame size={12} className="text-[var(--warning)]" />
              <span className="text-[12px] font-semibold text-[var(--warning)]">{streak}d</span>
            </div>
          )}
          {!loading && (
            user ? <UserMenu /> : (
              <Link href="/login" className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-1)] transition-all">
                <LogIn size={13} strokeWidth={2} /> Sign in
              </Link>
            )
          )}
        </div>
      </header>

      {/* ── Mobile top bar ──────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 h-[52px] flex md:hidden items-center justify-between px-4 glass-nav">
        <Link href="/" className="flex items-center gap-2 select-none">
          <div className="w-[26px] h-[26px] rounded-[7px] flex items-center justify-center bg-[var(--accent)]"
            style={{ boxShadow: '0 2px 8px rgba(108,111,253,0.4)' }}>
            <Mic size={12} className="text-white" strokeWidth={2.2} />
          </div>
          <span className="font-display font-bold text-[15px] text-[var(--text-primary)]">SpeakAI</span>
        </Link>
        <div className="flex items-center gap-2">
          {streak > 0 && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[var(--warning-muted)] border border-[rgba(255,159,10,0.15)]">
              <Flame size={11} className="text-[var(--warning)]" />
              <span className="text-[11px] font-semibold text-[var(--warning)]">{streak}d</span>
            </div>
          )}
          {!loading && (
            user ? (
              <button onClick={handleSignOut} className="flex items-center gap-1 px-2.5 py-1 rounded-[8px] border border-[var(--border-subtle)] text-[11px] text-[var(--text-tertiary)]">
                <LogOut size={11} strokeWidth={2} /> Out
              </button>
            ) : (
              <Link href="/login" className="flex items-center gap-1 px-2.5 py-1 rounded-[8px] border border-[var(--border-subtle)] text-[11px] text-[var(--text-tertiary)]">
                <LogIn size={11} strokeWidth={2} /> In
              </Link>
            )
          )}
        </div>
      </header>

      {/* ── Mobile bottom tab bar ───────────────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex md:hidden glass-tab pb-safe">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link key={href} href={href}
              className={cn(
                'flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-all duration-150 select-none',
                active ? 'text-[var(--accent)]' : 'text-[var(--text-quaternary)]'
              )}>
              <Icon size={20} strokeWidth={active ? 2.2 : 1.6} />
              <span className="text-[9px] font-semibold tracking-tight">{label}</span>
              {active && (
                <div className="w-1 h-1 rounded-full bg-[var(--accent)] mt-0.5" />
              )}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
