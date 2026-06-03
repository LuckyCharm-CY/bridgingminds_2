'use client'
import { Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Mic, Mail, Lock, Loader2, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next') ?? '/'
  const errorParam = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(errorParam === 'auth_failed' ? 'Authentication failed. Please try again.' : '')

  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) router.replace(next)
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { setError(error.message); setLoading(false); return }
      if (!data.session) { setError('No session returned. Please try again.'); setLoading(false); return }
      // Hard navigation so the auth cookie is sent to the server (middleware) on the next request.
      window.location.assign(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed. Check your connection.')
      setLoading(false)
    }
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
            <p className="font-display font-bold text-[22px] text-[var(--text-primary)]">Welcome back</p>
            <p className="text-[13px] text-[var(--text-tertiary)] mt-0.5">Sign in to SpeakAI</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="glass-card rounded-[20px] p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-[12px] bg-[var(--error-muted)] border border-[rgba(255,69,58,0.2)]">
              <AlertCircle size={14} className="text-[var(--error)] flex-shrink-0 mt-0.5" strokeWidth={2} />
              <p className="text-[12px] text-[var(--error)] leading-snug">{error}</p>
            </div>
          )}
          <div className="space-y-3">
            <div className="relative">
              <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-quaternary)]" strokeWidth={2} />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="Email" required className="input w-full pl-9" />
            </div>
            <div className="relative">
              <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-quaternary)]" strokeWidth={2} />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Password" required className="input w-full pl-9" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? <Loader2 size={15} className="animate-spin" strokeWidth={1.5} /> : null}
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-[13px] text-[var(--text-tertiary)]">
          No account?{' '}
          <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-[#a5b4fc] font-semibold hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>
}
