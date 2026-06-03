'use client'
import { useState } from 'react'
import VideoUpload from '@/components/video/VideoUpload'
import ScriptPractice from '@/components/video/ScriptPractice'
import { CheckCircle2, AlignLeft, ShieldCheck, Target, BarChart2, Timer } from 'lucide-react'

const WHAT = [
  { icon: AlignLeft,   label: 'Clarity',       desc: 'Logical structure and clear phrasing' },
  { icon: ShieldCheck, label: 'Confidence',     desc: 'Assertive language vs hedging patterns' },
  { icon: Target,      label: 'Persuasion',     desc: 'Evidence, storytelling, emotional hooks' },
  { icon: BarChart2,   label: 'Filler words',   desc: 'um, uh, like, basically, you know…'  },
  { icon: Timer,       label: 'Speaking pace',  desc: 'Ideal: 120–160 words per minute'      },
]

export default function VideoPracticePage() {
  const [videoUrl, setVideoUrl] = useState<string | undefined>()

  return (
    <div className="relative min-h-screen">
      <div className="absolute inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(ellipse at 20% 100%, rgba(50,215,75,0.04) 0%, transparent 55%)' }} />

      <div className="relative z-10 max-w-2xl mx-auto px-5 pt-[72px] pb-32 md:pb-12 space-y-7">

        <div className="animate-in">
          <h1 className="font-display text-title1 text-[var(--text-primary)]">Video Review</h1>
          <p className="text-[var(--text-secondary)] text-[14px] mt-1">
            Upload a recording or paste a script. Get precise AI coaching on your delivery.
          </p>
        </div>

        <div className="animate-in-d1 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 rounded-full bg-[var(--accent-muted)] flex items-center justify-center">
              <span className="text-[10px] font-bold text-[#a5b4fc]">1</span>
            </div>
            <p className="text-[14px] font-semibold text-[var(--text-primary)]">
              Upload video
              <span className="text-[var(--text-tertiary)] font-normal ml-1.5">— optional</span>
            </p>
            {videoUrl && <CheckCircle2 size={14} className="text-[var(--success)] ml-auto" strokeWidth={2} />}
          </div>
          <VideoUpload onUploaded={(f) => setVideoUrl(f.url)} />
        </div>

        <div className="animate-in-d2 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 rounded-full bg-[var(--accent-muted)] flex items-center justify-center">
              <span className="text-[10px] font-bold text-[#a5b4fc]">2</span>
            </div>
            <p className="text-[14px] font-semibold text-[var(--text-primary)]">Get AI feedback</p>
          </div>
          <ScriptPractice videoUrl={videoUrl} />
        </div>

        <div className="animate-in-d3 glass-card rounded-[20px] p-5">
          <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em] mb-4">WHAT WE ANALYSE</p>
          <div className="space-y-4">
            {WHAT.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-start gap-3">
                <div className="icon-container icon-sm bg-[var(--surface-2)] flex-shrink-0">
                  <Icon size={14} className="text-[var(--text-secondary)]" strokeWidth={1.8} />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-[var(--text-primary)]">{label}</p>
                  <p className="text-[12px] text-[var(--text-tertiary)] mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
