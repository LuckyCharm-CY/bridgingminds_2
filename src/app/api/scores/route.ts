import { NextRequest, NextResponse } from 'next/server'
import { scoreSpeech } from '@/lib/ai/scoring'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { transcript, isSpinChallenge, scenarioType, durationMins } = body as {
      transcript: string
      isSpinChallenge?: boolean
      scenarioType?: string
      durationMins?: number
    }

    if (!transcript?.trim()) {
      return NextResponse.json({
        data: {
          clarity: 0, confidence: 0, persuasion: 0,
          emotionalTone: 0, fillerWords: 0, overall: 0,
          feedback: 'No speech was recorded. Try speaking into the mic or typing your response.',
          fillerWordsList: [], wordCount: 0, wordsPerMinute: 0,
        }
      })
    }

    const score = await scoreSpeech(transcript, isSpinChallenge ?? false)

    // Persist to Supabase if the user is logged in
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('speech_sessions').insert({
          user_id: user.id,
          scenario_type: scenarioType ?? (isSpinChallenge ? 'spin_challenge' : 'simulation'),
          overall_score: score.overall,
          clarity: score.clarity,
          confidence: score.confidence,
          persuasion: score.persuasion,
          emotional_tone: score.emotionalTone,
          filler_words: score.fillerWords,
          word_count: score.wordCount,
          duration_mins: durationMins ?? null,
          feedback: score.feedback,
        })
      }
    } catch {
      // Non-fatal — don't fail the scoring response
    }

    return NextResponse.json({ data: score })
  } catch (err) {
    console.error('[scores]', err)
    return NextResponse.json({ error: 'Scoring failed' }, { status: 500 })
  }
}
