'use client'
import { useState } from 'react'
import { Bot, Users, Loader2, Mail, Copy, Check, ExternalLink } from 'lucide-react'
import type { DebateRoom, Difficulty } from '@/types'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth/context'
import { createAIDebateRoom } from '@/lib/debate/matchmaking'

interface InviteResult {
  inviteCode: string
  joinUrl: string
  roomId: string
  topic: string
}

export default function DebateLobby({ onJoin }: { onJoin: (room: DebateRoom, userId: string) => void }) {
  const { user } = useAuth()
  const [mode, setMode] = useState<'ai' | 'human'>('ai')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [username, setUsername] = useState(user?.user_metadata?.username ?? user?.email?.split('@')[0] ?? '')
  const [loading, setLoading] = useState(false)

  // vs Human invite state
  const [friendEmail, setFriendEmail] = useState('')
  const [invite, setInvite] = useState<InviteResult | null>(null)
  const [copied, setCopied] = useState(false)

  const userId = user?.id ?? `guest-${Date.now()}`

  const handleMatchAI = async () => {
    if (!username.trim()) return
    setLoading(true)
    try {
      const room = createAIDebateRoom(userId, username.trim(), difficulty)
      onJoin(room as DebateRoom, userId)
    } finally {
      setLoading(false) }
  }

  const handleSendInvite = async () => {
    if (!friendEmail.trim() || !username.trim()) return
    setLoading(true)
    try {
      const res = await fetch('/api/debate/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitedEmail: friendEmail.trim() }),
      })
      const json = await res.json()
      if (json.data) setInvite(json.data)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    if (!invite) return
    navigator.clipboard.writeText(invite.joinUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleGmailOpen = () => {
    if (!invite) return
    const subject = encodeURIComponent('You\'ve been challenged to a debate on SpeakAI!')
    const body = encodeURIComponent(
      `Hey!\n\nI'm challenging you to a debate on SpeakAI.\n\nMotion: "${invite.topic}"\n\nYou'll be arguing AGAINST the motion. Click the link below to accept and join:\n\n${invite.joinUrl}\n\nSee you in the arena!`
    )
    window.open(`https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(friendEmail)}&su=${subject}&body=${body}`, '_blank')
  }

  const handleStartAsHost = () => {
    if (!invite || !user) return
    const username = user.user_metadata?.username ?? user.email?.split('@')[0] ?? 'Host'
    const room: DebateRoom = {
      id: invite.roomId,
      topic: invite.topic,
      status: 'waiting',
      participants: [
        { userId: user.id, username, side: 'for', score: 0, isAI: false },
      ],
      rounds: [],
      createdAt: new Date().toISOString(),
    }
    onJoin(room, user.id)
  }

  return (
    <div className="space-y-5">
      <input
        type="text"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Your debate name"
        className="input"
      />

      <div className="space-y-2">
        <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em]">OPPONENT</p>
        <div className="grid grid-cols-2 gap-2.5">
          {([
            { value: 'ai', label: 'vs AI', desc: 'Available anytime', icon: Bot },
            { value: 'human', label: 'vs Human', desc: 'Invite a friend', icon: Users },
          ] as const).map(({ value, label, desc, icon: Icon }) => (
            <button
              key={value}
              onClick={() => { setMode(value); setInvite(null) }}
              className={cn(
                'p-4 rounded-[16px] border text-left transition-all card-interactive',
                mode === value
                  ? 'bg-[var(--surface-3)] border-[var(--border-strong)]'
                  : 'bg-[var(--surface-1)] border-[var(--border-subtle)]'
              )}
            >
              <div className="icon-container icon-sm mb-2.5" style={{
                background: mode === value ? 'var(--accent-muted)' : 'var(--surface-2)'
              }}>
                <Icon size={14} style={{ color: mode === value ? '#a5b4fc' : 'var(--text-tertiary)' }} strokeWidth={2} />
              </div>
              <div className={cn('font-display font-bold text-[14px]',
                mode === value ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]')}>
                {label}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5 font-medium">{desc}</div>
            </button>
          ))}
        </div>
      </div>

      {mode === 'ai' && (
        <div className="space-y-2">
          <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em]">DIFFICULTY</p>
          <div className="flex gap-2">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={cn(
                  'flex-1 py-2.5 rounded-[12px] border text-[13px] font-semibold capitalize transition-all',
                  difficulty === d
                    ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-tertiary)]'
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* vs Human: invite flow */}
      {mode === 'human' && !invite && (
        <div className="space-y-3">
          <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em]">FRIEND&apos;S EMAIL</p>
          <input
            type="email"
            value={friendEmail}
            onChange={(e) => setFriendEmail(e.target.value)}
            placeholder="friend@gmail.com"
            className="input"
          />
          <button
            onClick={handleSendInvite}
            disabled={!friendEmail.trim() || !username.trim() || loading}
            className="btn btn-primary w-full"
          >
            {loading ? <Loader2 size={15} className="animate-spin" strokeWidth={1.5} /> : <Mail size={15} strokeWidth={2} />}
            {loading ? 'Creating invite…' : 'Create Invite'}
          </button>
        </div>
      )}

      {/* Invite created — share options */}
      {mode === 'human' && invite && (
        <div className="space-y-3">
          <div className="p-4 rounded-[16px] border border-[rgba(50,215,75,0.25)] bg-[rgba(50,215,75,0.06)]">
            <p className="text-[12px] font-semibold text-[var(--success)] mb-2">Invite created!</p>
            <p className="text-[11px] text-[var(--text-tertiary)] mb-3 leading-snug">
              Motion: <span className="text-[var(--text-secondary)]">&ldquo;{invite.topic}&rdquo;</span>
            </p>

            {/* Link row */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] bg-[var(--surface-1)] border border-[var(--border-subtle)] mb-3">
              <p className="flex-1 text-[11px] text-[var(--text-tertiary)] truncate font-mono">{invite.joinUrl}</p>
              <button onClick={handleCopy} className="flex-shrink-0 p-1.5 rounded-[8px] hover:bg-[var(--surface-2)] transition-colors">
                {copied ? <Check size={12} className="text-[var(--success)]" /> : <Copy size={12} className="text-[var(--text-tertiary)]" />}
              </button>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleGmailOpen}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-[12px] border border-[rgba(234,67,53,0.3)] bg-[rgba(234,67,53,0.08)] text-[12px] font-semibold text-[#ef4444] hover:bg-[rgba(234,67,53,0.14)] transition-colors"
              >
                <ExternalLink size={12} strokeWidth={2} />
                Open Gmail
              </button>
              <button onClick={handleCopy} className="flex-1 btn btn-glass btn-sm">
                {copied ? 'Copied!' : 'Copy link'}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-quaternary)] text-center">
            While you wait for your friend — start the debate and they&apos;ll join when ready.
          </p>

          <button onClick={handleStartAsHost} className="btn btn-primary w-full">
            Enter Debate Room
          </button>

          <button onClick={() => setInvite(null)} className="btn btn-ghost btn-sm w-full">
            Cancel
          </button>
        </div>
      )}

      {mode === 'ai' && (
        <button
          onClick={handleMatchAI}
          disabled={!username.trim() || loading}
          className="btn btn-primary w-full"
        >
          {loading ? <Loader2 size={15} className="animate-spin" strokeWidth={1.5} /> : null}
          {loading ? 'Starting…' : 'Start Debate'}
        </button>
      )}
    </div>
  )
}
