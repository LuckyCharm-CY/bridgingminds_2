// ─── Architecture note ────────────────────────────────────────────────────────
// Production: Use Web Audio API AudioContext + AnalyserNode
// Integration path:
//   1. const ctx = new AudioContext()
//   2. const source = ctx.createMediaStreamSource(stream)
//   3. const analyser = ctx.createAnalyser()
//   4. source.connect(analyser)
//   5. Read analyser.getByteFrequencyData() on animation frame → compute pitch/energy
// ─────────────────────────────────────────────────────────────────────────────

export interface VoiceMetrics {
  pitch: number        // Hz (mock: 80–300)
  energy: number       // 0–1 RMS amplitude
  speechRate: number   // words per minute (estimated)
  silenceRatio: number // 0–1 (fraction of silence)
}

export function mockAnalyzeVoice(): VoiceMetrics {
  return {
    pitch: 120 + Math.random() * 80,
    energy: 0.3 + Math.random() * 0.5,
    speechRate: 120 + Math.random() * 60,
    silenceRatio: Math.random() * 0.2,
  }
}

export function detectFillerWords(transcript: string): { word: string; count: number }[] {
  const fillers = ['um', 'uh', 'like', 'you know', 'basically', 'literally', 'sort of', 'kind of', 'right', 'actually', 'so']
  const lower = transcript.toLowerCase()
  return fillers
    .map((word) => {
      const regex = new RegExp(`\\b${word}\\b`, 'g')
      const matches = lower.match(regex)
      return { word, count: matches?.length ?? 0 }
    })
    .filter((f) => f.count > 0)
    .sort((a, b) => b.count - a.count)
}

export function estimateWordsPerMinute(transcript: string, durationMs: number): number {
  if (durationMs <= 0) return 0
  const wordCount = transcript.trim().split(/\s+/).length
  const minutes = durationMs / 60000
  return Math.round(wordCount / minutes)
}
