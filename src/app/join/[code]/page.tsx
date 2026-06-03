'use client'
import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Swords, Loader2, AlertCircle, ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth/context'

interface InviteData {
  invite_code: string
  debate_rooms: { id: string; topic: string; status: string }
  profiles: { username: string }
}

export default function JoinDebatePage() {
  const { code } = useParams<{ code: string }>()
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [invite, setInvite] = useState<InviteData | null>(null)
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    if (!code) return
    fetch(`/api/debate/invite?code=${code}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) setError(json.error)
        else setInvite(json.data)
      })
      .finally(() => setFetching(false))
  }, [code])

  const handleJoin = async () => {
    if (!user || !invite) return
    setJoining(true)
    const supabase = createClient()
    const username = user.user_metadata?.username ?? user.email?.split('@')[0] ?? 'Opponent'

    // Mark invite accepted
    await supabase
      .from('debate_invites')
      .update({ status: 'accepted' })
      .eq('invite_code', code)

    // Add as participant (AGAINST side)
    await supabase.from('debate_participants').insert({
      room_id: invite.debate_rooms.id,
      user_id: user.id,
      username,
      side: 'against',
      is_ai: false,
    })

    // Update room status
    await supabase
      .from('debate_rooms')
      .update({ status: 'in_progress' })
      .eq('id', invite.debate_rooms.id)

    // Navigate to debate arena with room pre-loaded via query param
    router.push(`/debate-arena?room=${invite.debate_rooms.id}`)
  }

  if (authLoading || fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={24} className="text-[var(--accent)] animate-spin" strokeWidth={1.5} />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5">
        <div className="max-w-[360px] w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[var(--accent-muted)] flex items-center justify-center mx-auto">
            <Swords size={20} className="text-[#a5b4fc]" strokeWidth={2} />
          </div>
          <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">You&apos;ve been challenged!</p>
          <p className="text-[13px] text-[var(--text-secondary)]">Sign in or create an account to accept this debate invite.</p>
          <a
            href={`/login?next=/join/${code}`}
            className="btn btn-primary w-full inline-flex justify-center"
          >
            Sign in to join <ArrowRight size={14} strokeWidth={2} />
          </a>
          <a href={`/signup?next=/join/${code}`} className="block text-[13px] text-[#a5b4fc] hover:underline">
            New here? Create account
          </a>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5">
        <div className="max-w-[360px] w-full text-center space-y-4">
          <AlertCircle size={32} className="text-[var(--error)] mx-auto" strokeWidth={1.5} />
          <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">Invite unavailable</p>
          <p className="text-[13px] text-[var(--text-secondary)]">{error}</p>
          <a href="/debate-arena" className="btn btn-glass btn-sm inline-flex">Go to Debate Arena</a>
        </div>
      </div>
    )
  }

  if (!invite) return null

  return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="max-w-[400px] w-full space-y-5">
        <div className="glass-card rounded-[20px] p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[rgba(244,114,182,0.12)] flex items-center justify-center mx-auto">
            <Swords size={20} style={{ color: '#f9a8d4' }} strokeWidth={2} />
          </div>
          <div>
            <p className="text-[12px] font-semibold text-[var(--text-quaternary)] tracking-wider mb-1">DEBATE CHALLENGE</p>
            <p className="font-display font-bold text-[20px] text-[var(--text-primary)]">
              {invite.profiles?.username ?? 'Someone'} challenged you!
            </p>
          </div>

          <div className="px-4 py-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-1)]">
            <p className="text-[11px] text-[var(--text-quaternary)] mb-1">MOTION</p>
            <p className="text-[14px] font-medium text-[var(--text-primary)] leading-snug">
              &ldquo;{invite.debate_rooms.topic}&rdquo;
            </p>
          </div>

          <div className="flex gap-2 text-[12px] text-[var(--text-tertiary)]">
            <div className="flex-1 py-2 rounded-[10px] bg-[var(--surface-1)] border border-[var(--border-subtle)]">
              <p className="font-semibold text-[var(--text-primary)]">{invite.profiles?.username ?? '—'}</p>
              <p className="text-[10px] mt-0.5">FOR the motion</p>
            </div>
            <div className="flex-1 py-2 rounded-[10px] bg-[var(--surface-1)] border border-[var(--border-subtle)]">
              <p className="font-semibold text-[var(--text-primary)]">You</p>
              <p className="text-[10px] mt-0.5">AGAINST the motion</p>
            </div>
          </div>

          <button
            onClick={handleJoin}
            disabled={joining}
            className="btn btn-primary w-full"
          >
            {joining ? <Loader2 size={15} className="animate-spin" strokeWidth={1.5} /> : <Swords size={15} strokeWidth={2} />}
            {joining ? 'Joining…' : 'Accept & Join Debate'}
          </button>
        </div>
      </div>
    </div>
  )
}
