import Anthropic from '@anthropic-ai/sdk'
import type { SpeechScore } from '@/types'
import { SCORING_PROMPT, SPIN_EVAL_PROMPT } from './prompts'

function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set. Add it to .env.local.')
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
}

// ─── Scoring weights ──────────────────────────────────────────────────────────
// These 4 dimensions sum to 100% — overall is computed here, not by the LLM
const WEIGHTS = {
  clarity:       0.28,   // biggest driver: if ideas aren't clear, nothing else matters
  confidence:    0.22,
  persuasion:    0.28,   // equal to clarity: core purpose of communication
  emotionalTone: 0.14,
  fillerWords:   0.08,   // calculated separately — smallest weight, most measurable
}

// ─── Filler word detection (server-side, deterministic) ──────────────────────
const FILLER_PATTERNS = [
  /\bum+\b/gi,
  /\buh+\b/gi,
  /\b(you know)\b/gi,
  /\blike\b(?!\s+(to|that|how|when|if|a\b|an\b|the\b|\w+ing\b))/gi, // "like" as filler, not comparison
  /\bbasically\b/gi,
  /\bliterally\b/gi,
  /\bsort of\b/gi,
  /\bkind of\b/gi,
  /\bI mean\b/gi,
  /\bright\??\b/gi,
  /\bso\b(?=\s*,|\s+um|\s+uh)/gi,  // "so" followed by pause markers
  /\bactually\b/gi,
  /\banyway(s)?\b/gi,
]

function detectFillers(transcript: string): { list: string[]; score: number } {
  const found: Record<string, number> = {}
  const lower = transcript.toLowerCase()

  for (const pattern of FILLER_PATTERNS) {
    const matches = lower.match(pattern)
    if (matches) {
      const key = matches[0].toLowerCase().trim()
      found[key] = (found[key] ?? 0) + matches.length
    }
  }

  const totalFillers = Object.values(found).reduce((a, b) => a + b, 0)
  const wordCount = transcript.trim().split(/\s+/).length || 1

  // Score formula: starts at 100, each filler per 100 words costs 8 points
  // A speaker using 1 filler every 20 words (~5%) scores ≈ 60
  const fillerRate = totalFillers / wordCount
  const score = Math.round(Math.max(0, 100 - fillerRate * 800))

  const list = Object.entries(found)
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => count > 1 ? `${word} (×${count})` : word)

  return { list, score }
}

// ─── Overall calculation ──────────────────────────────────────────────────────
function calcOverall(
  clarity: number,
  confidence: number,
  persuasion: number,
  emotionalTone: number,
  fillerWords: number
): number {
  return Math.round(
    clarity       * WEIGHTS.clarity +
    confidence    * WEIGHTS.confidence +
    persuasion    * WEIGHTS.persuasion +
    emotionalTone * WEIGHTS.emotionalTone +
    fillerWords   * WEIGHTS.fillerWords
  )
}

// ─── Main scorer ──────────────────────────────────────────────────────────────
export async function scoreSpeech(transcript: string, isSpinChallenge = false): Promise<SpeechScore> {
  if (!transcript.trim()) return emptyScore('No speech detected. Please try again.')

  // Compute filler score deterministically
  const { list: fillerWordsList, score: fillerWords } = detectFillers(transcript)

  const systemPrompt = isSpinChallenge
    ? `${SCORING_PROMPT}\n\n${SPIN_EVAL_PROMPT}`
    : SCORING_PROMPT

  try {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      // Just enough for the JSON. Spin needs more (summary + 4 suggestions); plain scoring is compact.
      // Don't go lower — truncated JSON fails to parse and scoring breaks entirely.
      max_tokens: isSpinChallenge ? 450 : 280,
      system: systemPrompt + '\n\nRespond with ONLY a valid JSON object. No markdown, no explanation.',
      messages: [{ role: 'user', content: `Transcript to evaluate:\n\n"${transcript}"` }],
      temperature: 0.1,  // low temperature for consistent scoring
    })

    const raw = JSON.parse(response.content[0].type === 'text' ? response.content[0].text : '{}')
    const clamp = (v: unknown) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)))

    const clarity       = clamp(raw.clarity)
    const confidence    = clamp(raw.confidence)
    const persuasion    = clamp(raw.persuasion)
    const emotionalTone = clamp(raw.emotionalTone)

    return {
      clarity,
      confidence,
      persuasion,
      emotionalTone,
      fillerWords,                   // from our deterministic counter
      overall: calcOverall(clarity, confidence, persuasion, emotionalTone, fillerWords),
      feedback:       String(raw.feedback ?? 'No feedback available.'),
      fillerWordsList,               // from our deterministic counter
      wordCount:      Number(raw.wordCount)      || transcript.trim().split(/\s+/).length,
      wordsPerMinute: Number(raw.wordsPerMinute) || 0,
      contentSummary: raw.contentSummary ? String(raw.contentSummary) : undefined,
      suggestions:    Array.isArray(raw.suggestions) ? raw.suggestions.map(String).filter(Boolean) : undefined,
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('quota') || msg.includes('rate') || msg.includes('credit')) {
      return emptyScore('API credits required. Add billing at console.anthropic.com.')
    }
    console.error('[scoring]', msg)
    return emptyScore('Scoring failed. Please try again.')
  }
}

function emptyScore(feedback: string): SpeechScore {
  return {
    clarity: 0, confidence: 0, persuasion: 0,
    emotionalTone: 0, fillerWords: 0, overall: 0,
    feedback, fillerWordsList: [], wordCount: 0, wordsPerMinute: 0,
  }
}
