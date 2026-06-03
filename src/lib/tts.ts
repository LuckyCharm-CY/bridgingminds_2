'use client'

import type { ScenarioType } from '@/types'

// ─── Active audio state ───────────────────────────────────────────────────────
let activeAudio: HTMLAudioElement | null = null
let activeSpeech: SpeechSynthesisUtterance | null = null
let useElevenLabs = true // toggled to false if API key not present
let pendingTimers: ReturnType<typeof setTimeout>[] = []  // queued browser-TTS sentences

// ─── Text cleaner ─────────────────────────────────────────────────────────────
export function cleanForSpeech(text: string): string {
  return text
    .replace(/\*[^*]*\*/g, '')
    .replace(/_[^_]*_/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/#{1,6}\s/g, '')
    .replace(/^\s*[-*•]\s/gm, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

// ─── Stop anything currently playing ─────────────────────────────────────────
export function stop(): void {
  // Cancel any queued sentences scheduled by speakBrowser
  pendingTimers.forEach(clearTimeout)
  pendingTimers = []
  if (activeAudio) {
    activeAudio.pause()
    activeAudio.src = ''
    activeAudio = null
  }
  if (typeof window !== 'undefined') {
    window.speechSynthesis?.cancel()
    activeSpeech = null
  }
}

// ─── ElevenLabs TTS ───────────────────────────────────────────────────────────
async function speakElevenLabs(text: string, scenarioType: ScenarioType): Promise<void> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, scenarioType }),
  })

  if (!res.ok) {
    // Persistent failures (no key 503, bad key 401, out of quota 402, forbidden 403,
    // rate limit 429) won't recover this session — disable ElevenLabs and use the
    // browser voice from now on so we don't lag every message retrying a dead endpoint.
    if ([401, 402, 403, 429, 503].includes(res.status)) {
      useElevenLabs = false
      console.warn(`[tts] ElevenLabs disabled for this session (HTTP ${res.status}) — using browser voice.`)
    }
    throw new Error(`TTS API ${res.status}`)
  }

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const audio = new Audio(url)
  activeAudio = audio

  return new Promise((resolve, reject) => {
    audio.onended = () => { URL.revokeObjectURL(url); activeAudio = null; resolve() }
    audio.onerror = () => { URL.revokeObjectURL(url); activeAudio = null; reject(new Error('Audio playback failed')) }
    audio.play().catch(reject)
  })
}

// ─── Web Speech API fallback ──────────────────────────────────────────────────
// Voice profiles for browser fallback
const BROWSER_PROFILES: Record<ScenarioType, { gender: 'male' | 'female'; rate: number; pitch: number }> = {
  job_interview:        { gender: 'male',   rate: 0.93, pitch: 0.92 },
  angry_customer:       { gender: 'female', rate: 1.18, pitch: 1.18 },
  university_professor: { gender: 'male',   rate: 0.82, pitch: 0.87 },
  debate_opponent:      { gender: 'male',   rate: 1.05, pitch: 1.0  },
  networking:           { gender: 'female', rate: 1.0,  pitch: 1.12 },
  presentation:         { gender: 'female', rate: 0.97, pitch: 1.06 },
}

const FEMALE_VOICES = ['Samantha (Enhanced)', 'Samantha', 'Susan (Enhanced)', 'Victoria (Enhanced)', 'Victoria', 'Karen', 'Google UK English Female']
const MALE_VOICES   = ['Alex (Enhanced)', 'Alex', 'Daniel (Enhanced)', 'Daniel', 'Tom', 'Google UK English Male']
const voiceCache: { male?: SpeechSynthesisVoice; female?: SpeechSynthesisVoice } = {}

function resolveVoice(gender: 'male' | 'female'): SpeechSynthesisVoice | null {
  if (voiceCache[gender]) return voiceCache[gender]!
  const all = window.speechSynthesis.getVoices()
  if (!all.length) return null
  const priority = gender === 'female' ? FEMALE_VOICES : MALE_VOICES
  for (const name of priority) {
    const v = all.find((x) => x.name === name)
    if (v) { voiceCache[gender] = v; return v }
  }
  const fallback = all.find((v) =>
    v.lang.startsWith('en') &&
    (gender === 'female'
      ? ['female','samantha','victoria','karen','susan','zira','hazel','siri'].some(h => v.name.toLowerCase().includes(h))
      : ['male','alex','daniel','fred','david','mark'].some(h => v.name.toLowerCase().includes(h)))
  ) ?? all.find((v) => v.lang.startsWith('en')) ?? all[0]
  if (fallback) voiceCache[gender] = fallback
  return fallback ?? null
}

function speakBrowser(text: string, scenarioType: ScenarioType): void {
  if (!window.speechSynthesis) return
  const profile = BROWSER_PROFILES[scenarioType]
  const sentences = text.split(/(?<=[.!?])\s+/).filter(s => s.length > 1)
  let delay = 0

  sentences.forEach((sentence) => {
    const timer = setTimeout(() => {
      const utt = new SpeechSynthesisUtterance(sentence)
      utt.rate  = profile.rate
      utt.pitch = profile.pitch + (Math.random() - 0.5) * 0.06  // slight variation
      utt.volume = 1
      const voice = resolveVoice(profile.gender)
      if (voice) utt.voice = voice
      activeSpeech = utt
      window.speechSynthesis.speak(utt)
    }, delay)
    pendingTimers.push(timer)
    delay += (sentence.split(' ').length / (profile.rate * 2.5)) * 1000 + 160
  })
}

// ─── Public API ───────────────────────────────────────────────────────────────
export async function speak(rawText: string, scenarioType: ScenarioType, muted = false): Promise<void> {
  if (typeof window === 'undefined' || muted) return

  stop()
  const text = cleanForSpeech(rawText)
  if (!text) return

  if (useElevenLabs) {
    try {
      await speakElevenLabs(text, scenarioType)
      return
    } catch (err) {
      console.warn('[tts] ElevenLabs failed, falling back to browser:', err)
      // Fall through to browser TTS
    }
  }

  speakBrowser(text, scenarioType)
}

export function isSpeaking(): boolean {
  if (activeAudio && !activeAudio.paused) return true
  return typeof window !== 'undefined' && (window.speechSynthesis?.speaking ?? false)
}
