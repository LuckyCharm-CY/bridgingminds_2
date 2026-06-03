import { NextRequest, NextResponse } from 'next/server'
import { mockCaptureEmotionSnapshot, aggregateEmotionSnapshots } from '@/lib/emotion/face-detection'
import { mockAnalyzeVoice } from '@/lib/emotion/voice-analysis'
import type { EmotionSnapshot } from '@/types'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { snapshots } = body as { snapshots?: EmotionSnapshot[] }

    if (snapshots && snapshots.length > 0) {
      // Aggregate provided snapshots
      const analysis = aggregateEmotionSnapshots(snapshots)
      return NextResponse.json({ data: analysis })
    }

    // Return a fresh mock snapshot for real-time polling
    const snapshot = mockCaptureEmotionSnapshot(Date.now())
    const voice = mockAnalyzeVoice()
    return NextResponse.json({ data: { snapshot, voice } })
  } catch (err) {
    console.error('[emotion]', err)
    return NextResponse.json({ error: 'Emotion analysis failed' }, { status: 500 })
  }
}
