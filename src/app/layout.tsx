import type { Metadata } from 'next'
import './globals.css'
import Navbar from '@/components/layout/Navbar'
import { AuthProvider } from '@/lib/auth/context'

export const metadata: Metadata = {
  title: 'SpeakAI — Communication Simulator',
  description: 'Train real-world communication, confidence, and persuasion with AI-powered simulations.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main className="pt-14 pb-20 md:pb-0 min-h-screen">{children}</main>
        </AuthProvider>
      </body>
    </html>
  )
}
