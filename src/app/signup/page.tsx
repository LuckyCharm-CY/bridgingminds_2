'use client'
import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Mic, Mail, Lock, User, Loader2, AlertCircle, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next') ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const supabase = createClient()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return }
    setLoading(true)
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username: username.trim() || email.split('@')[0] },
          emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      })
      if (error) { setError(error.message); return }
      setSuccess(true)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5">
        <div className="w-full max-w-[380px] text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[var(--success-muted)] flex items-center justify-center mx-auto"
            style={{ border: '1px solid rgba(50,215,75,0.3)' }}>
            <CheckCircle size={24} className="text-[var(--success)]" strokeWidth={1.8} />
          </div>
          <div>
            <p className="font-display font-bold text-[20px] text-[var(--text-primary)]">Check your email</p>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1.5">
              We sent a confirmation link to <span className="text-[var(--text-primary)] font-medium">{email}</span>.
              Click it to activate your account.
            </p>
          </div>
          <Link href="/login" className="btn btn-glass btn-sm inline-flex">Back to login</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="w-full max-w-[380px] space-y-6">
        <div className="flex flex-col items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-[14px] flex items-center justify-center bg-[var(--accent)]"
            style={{ boxShadow: '0 4px 20px rgba(108,111,253,0.45)' }}>
            <Mic size={22} className="text-white" strokeWidth={2.2} />
          </div>
          <div className="text-center">
            <p className="font-display font-bold text-[22px] text-[var(--text-primary)]">Create account</p>
            <p className="text-[13px] text-[var(--text-tertiary)] mt-0.5">Start training your communication</p>
          </div>
        </div>

        <form onSubmit={handleSignup} className="glass-card rounded-[20px] p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-[12px] bg-[var(--error-muted)] border border-[rgba(255,69,58,0.2)]">
              <AlertCircle size={14} className="text-[var(--error)] flex-shrink-0 mt-0.5" strokeWidth={2} />
              <p className="text-[12px] text-[var(--error)] leading-snug">{error}</p>
            </div>
          )}
          <div className="space-y-3">
            <div className="relative">
              <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-quaternary)]" strokeWidth={2} />
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                placeholder="Display name (optional)" className="input w-full pl-9" />
            </div>
            <div className="relative">
              <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-quaternary)]" strokeWidth={2} />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="Email" required className="input w-full pl-9" />
            </div>
            <div className="relative">
              <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-quaternary)]" strokeWidth={2} />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)" required className="input w-full pl-9" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? <Loader2 size={15} className="animate-spin" strokeWidth={1.5} /> : null}
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-[13px] text-[var(--text-tertiary)]">
          Already have an account?{' '}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-[#a5b4fc] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return <Suspense><SignupForm /></Suspense>
}
