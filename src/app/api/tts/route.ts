import { NextRequest, NextResponse } from 'next/server'
import type { ScenarioType } from '@/types'

// ─── ElevenLabs voice mapping per scenario ────────────────────────────────────
// All of these are free ElevenLabs voices (no subscription needed for basic use)
const VOICE_MAP: Record<ScenarioType, { voiceId: string; name: string; stability: number; style: number }> = {
  job_interview: {
    voiceId: 'pNInz6obpgDQGcFmaJgB', // Adam — measured, professional male
    name: 'Adam',
    stability: 0.65,
    style: 0.20,
  },
  angry_customer: {
    voiceId: 'EXAVITQu4vr4xnSDxMaL', // Bella — energetic, expressive female
    name: 'Bella',
    stability: 0.35, // lower stability = more variation = more emotional
    style: 0.60,
  },
  university_professor: {
    voiceId: 'VR6AewLTigWG4xSOukaG', // Arnold — deep, authoritative male
    name: 'Arnold',
    stability: 0.75,
    style: 0.15,
  },
  debate_opponent: {
    voiceId: 'TxGEqnHWrfWFTfGW9XjX', // Josh — confident, assertive male
    name: 'Josh',
    stability: 0.55,
    style: 0.45,
  },
  networking: {
    voiceId: '21m00Tcm4TlvDq8ikWAM', // Rachel — warm, natural female
    name: 'Rachel',
    stability: 0.55,
    style: 0.35,
  },
  presentation: {
    voiceId: 'MF3mGyEYCl7XYWbV9V6O', // Elli — clear, engaging female
    name: 'Elli',
    stability: 0.60,
    style: 0.40,
  },
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'no_key' }, { status: 503 })
  }

  try {
    const { text, scenarioType } = await req.json() as { text: string; scenarioType: ScenarioType }
    if (!text?.trim()) return NextResponse.json({ error: 'No text' }, { status: 400 })

    const voice = VOICE_MAP[scenarioType] ?? VOICE_MAP.job_interview

    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2_5', // fast + high quality
          voice_settings: {
            stability: voice.stability,
            similarity_boost: 0.80,
            style: voice.style,
            use_speaker_boost: true,
          },
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      console.error('[tts] ElevenLabs error:', res.status, err)
      return NextResponse.json({ error: 'ElevenLabs error', detail: err }, { status: res.status })
    }

    const audioBuffer = await res.arrayBuffer()
    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    console.error('[tts]', err)
    return NextResponse.json({ error: 'TTS failed' }, { status: 500 })
  }
}
