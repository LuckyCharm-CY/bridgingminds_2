import type { EmotionLabel, EmotionSnapshot } from '@/types'

// ─── Architecture note ────────────────────────────────────────────────────────
// Production: Replace mock* functions with TensorFlow.js + face-api.js
// Integration path:
//   1. Load face-api.js models from /public/models/
//   2. Feed MediaStream frames to faceapi.detectSingleFace().withFaceExpressions()
//   3. Map faceapi expression scores → EmotionSnapshot
//   4. Call analyzeVoicePitch() from voice-analysis.ts in parallel
// ─────────────────────────────────────────────────────────────────────────────

const EMOTION_LABELS: EmotionLabel[] = [
  'neutral', 'happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised', 'confident', 'nervous',
]

function randomScore(): number {
  return Math.random()
}

function normalizeScores(raw: Record<EmotionLabel, number>): Record<EmotionLabel, number> {
  const total = Object.values(raw).reduce((a, b) => a + b, 0)
  const result = {} as Record<EmotionLabel, number>
  for (const key of EMOTION_LABELS) {
    result[key] = total > 0 ? raw[key] / total : 0
  }
  return result
}

export function mockCaptureEmotionSnapshot(timestamp: number): EmotionSnapshot {
  const raw = {} as Record<EmotionLabel, number>
  for (const label of EMOTION_LABELS) {
    raw[label] = randomScore()
  }
  // Bias toward neutral/confident for a realistic demo
  raw.neutral += 1.5
  raw.confident += 0.8
  const scores = normalizeScores(raw)
  const dominant = (Object.entries(scores) as [EmotionLabel, number][])
    .sort((a, b) => b[1] - a[1])[0][0]
  return { timestamp, dominant, scores }
}

export function aggregateEmotionSnapshots(snapshots: EmotionSnapshot[]) {
  if (snapshots.length === 0) {
    return { dominantOverall: 'neutral' as EmotionLabel, averageConfidence: 50, nervousnessLevel: 30, energyLevel: 50 }
  }
  const totals = {} as Record<EmotionLabel, number>
  for (const label of EMOTION_LABELS) totals[label] = 0
  for (const snap of snapshots) {
    for (const label of EMOTION_LABELS) totals[label] += snap.scores[label]
  }
  const dominantOverall = (Object.entries(totals) as [EmotionLabel, number][])
    .sort((a, b) => b[1] - a[1])[0][0]
  const avgConfidence = (totals.confident / snapshots.length) * 100
  const nervousnessLevel = (totals.nervous / snapshots.length) * 100
  const energyLevel = ((totals.happy + totals.confident + totals.surprised) / (3 * snapshots.length)) * 100
  return {
    dominantOverall,
    averageConfidence: Math.round(avgConfidence),
    nervousnessLevel: Math.round(nervousnessLevel),
    energyLevel: Math.round(energyLevel),
  }
}
