import Link from 'next/link'
import { Mic } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 text-center px-6">
      <div className="icon-container icon-xl mx-auto bg-[var(--surface-2)]">
        <Mic size={24} className="text-[var(--text-tertiary)]" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-5xl font-black text-white mb-2">404</p>
        <p className="text-gray-400">Wrong room. Your next practice session is waiting.</p>
      </div>
      <Link href="/" className="btn-glow inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-colors">
        Go home
      </Link>
    </div>
  )
}
