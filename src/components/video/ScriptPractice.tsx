'use client'
import { useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import ScoreBar from '@/components/ui/ScoreBar'
import type { SpeechScore } from '@/types'
import { Loader2, FileText, Mic } from 'lucide-react'

interface Props {
  videoUrl?: string
}

export default function ScriptPractice({ videoUrl }: Props) {
  const [script, setScript] = useState('')
  const [transcript, setTranscript] = useState('')
  const [score, setScore] = useState<SpeechScore | null>(null)
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState<'script' | 'record'>('script')

  const handleScriptAnalyze = useCallback(async () => {
    if (!script.trim()) return
    setLoading(true)
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: script }),
      })
      const json = await res.json()
      if (json.data) setScore(json.data)
    } finally {
      setLoading(false)
    }
  }, [script])

  return (
    <div className="space-y-6">
      {videoUrl && (
        <Card>
          <video src={videoUrl} controls className="w-full rounded-xl" />
        </Card>
      )}

      <div className="flex gap-2">
        {(['script', 'record'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all capitalize ${
              mode === m ? 'border-brand-500 bg-brand-600/10 text-white' : 'border-surface-border text-gray-400'
            }`}
          >
            {m === 'script' ? <><FileText size={14} className="inline mr-1.5" />Paste Script</> : <><Mic size={14} className="inline mr-1.5" />Live Record</>}
          </button>
        ))}
      </div>

      {mode === 'script' && (
        <div className="space-y-3">
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Paste your script or speech transcript here for AI analysis..."
            className="w-full bg-surface-card border border-surface-border rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 resize-none h-48 focus:outline-none focus:border-brand-500 transition-colors"
          />
          <Button size="lg" className="w-full" onClick={handleScriptAnalyze} disabled={!script.trim() || loading}>
            {loading ? <><Loader2 size={16} className="animate-spin" /> Analyzing...</> : 'Analyze Script'}
          </Button>
        </div>
      )}

      {mode === 'record' && (
        <Card className="text-center py-12">
          <Mic size={40} className="text-brand-500 mx-auto mb-3" />
          <p className="text-white font-medium">Live recording coming soon</p>
          <p className="text-gray-400 text-sm mt-1">Use the Simulation page for live practice with AI feedback</p>
        </Card>
      )}

      {score && (
        <Card glow>
          <h3 className="text-white font-semibold mb-5">Script Analysis</h3>
          <div className="space-y-4">
            <ScoreBar label="Clarity" value={score.clarity} />
            <ScoreBar label="Confidence" value={score.confidence} />
            <ScoreBar label="Persuasion" value={score.persuasion} />
            <ScoreBar label="Emotional Tone" value={score.emotionalTone} />
            <ScoreBar label="Filler-Free" value={score.fillerWords} />
          </div>
          <div className="mt-5 p-4 bg-surface rounded-xl border border-surface-border">
            <p className="text-gray-300 text-sm leading-relaxed">{score.feedback}</p>
          </div>
        </Card>
      )}
    </div>
  )
}
