import { NextRequest, NextResponse } from 'next/server'

// Speech-to-text via OpenAI Whisper (requires OPENAI_API_KEY)
// If no key is set, the frontend falls back to browser Web Speech API instead.
export async function POST(req: NextRequest) {
  const openaiKey = process.env.OPENAI_API_KEY
  if (!openaiKey) {
    return NextResponse.json(
      { error: 'no_stt_key', message: 'No OpenAI key — using browser speech recognition instead.' },
      { status: 503 }
    )
  }

  try {
    const { default: OpenAI } = await import('openai')
    const openai = new OpenAI({ apiKey: openaiKey })
    const formData = await req.formData()
    const audioFile = formData.get('audio') as File | null
    if (!audioFile) return NextResponse.json({ error: 'No audio file provided' }, { status: 400 })

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: 'whisper-1',
      language: 'en',
    })
    return NextResponse.json({ data: { transcript: transcription.text } })
  } catch (err) {
    console.error('[speech]', err)
    return NextResponse.json({ error: 'Transcription failed' }, { status: 500 })
  }
}
