'use client'
import React, { useState, useRef, useCallback, useEffect, createRef } from 'react'
import { Mic, MicOff, Square, Play } from 'lucide-react'
import VoiceWaveform from '@/components/ui/VoiceWaveform'
import WebcamEmotionDetector, { type WebcamEmotionHandle } from '@/components/emotion/WebcamEmotionDetector'
import CoachingHint from '@/components/emotion/CoachingHint'
import { cn } from '@/lib/utils'
import type { SpinTopic, EmotionLabel } from '@/types'

const DURATION = 60

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${sec.toString().padStart(2, '0')}`
}

interface Props {
  topic: SpinTopic
  onComplete: (transcript: string, duration: number, snapshots: ReturnType<WebcamEmotionHandle['getSnapshots']>) => void
}

export default function ChallengeTimer({ topic, onComplete }: Props) {
  const [phase, setPhase] = useState<'prep' | 'speaking' | 'done'>('prep')
  const [remaining, setRemaining] = useState(DURATION)
  const [isRecording, setIsRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [inputText, setInputText] = useState('')
  const [currentEmotion, setCurrentEmotion] = useState<EmotionLabel>('neutral')
  const [micStream, setMicStream] = useState<MediaStream | null>(null)
  const [speechError, setSpeechError] = useState('')
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const startTimeRef = useRef<number>(0)
  const keepListeningRef = useRef(false)
  const webcamRef = createRef<WebcamEmotionHandle>()

  useEffect(() => {
    if (phase !== 'speaking') return
    if (remaining <= 0) {
      handleStop()
      return
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000)
    return () => clearTimeout(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, remaining])

  const handleStart = useCallback(async () => {
    setSpeechError('')
    startTimeRef.current = Date.now()
    setPhase('speaking')

    // Request the mic up front — gives a clear permission prompt and powers the live waveform.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      setMicStream(stream)
    } catch {
      setSpeechError('Microphone blocked. Click the camera/mic icon in your browser address bar, allow access, then retry — or type your speech below.')
      setIsRecording(false)
      return
    }

    // Use Web Speech API for live transcription (no API key needed)
    const SR: typeof SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setSpeechError('Live transcription isn\'t supported in this browser. Use Chrome or Edge, or type your speech below.')
      setIsRecording(false)
      return
    }

    const parts: string[] = []
    keepListeningRef.current = true

    const startRecognition = () => {
      const recognition = new SR()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'
      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) parts.push(event.results[i][0].transcript)
        }
        const interim = event.results[event.results.length - 1]
        const interimText = interim && !interim.isFinal ? ' ' + (interim[0]?.transcript ?? '') : ''
        setTranscript((parts.join(' ') + interimText).trim())
      }
      recognition.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setSpeechError('Microphone access was denied. Allow it in your browser, or type below.')
          keepListeningRef.current = false
          setIsRecording(false)
        }
        // 'no-speech' / 'aborted' are recoverable — onend will restart
      }
      recognition.onend = () => {
        // Chrome stops recognition after pauses; restart while the user is still speaking.
        if (keepListeningRef.current) {
          try { recognition.start() } catch {}
        }
      }
      recognition.start()
      ;(mediaRecorderRef as React.MutableRefObject<SpeechRecognition | null>).current = recognition
    }

    startRecognition()
    setIsRecording(true)
  }, [])

  const handleStop = useCallback(() => {
    keepListeningRef.current = false
    ;(mediaRecorderRef as React.MutableRefObject<SpeechRecognition | null>).current?.stop()
    micStream?.getTracks().forEach((t) => t.stop())
    setIsRecording(false)
    setPhase('done')
    const duration = Math.round((Date.now() - startTimeRef.current) / 1000)
    const snapshots = webcamRef.current?.getSnapshots() ?? []
    setTimeout(() => onComplete(transcript || inputText, duration, snapshots), 300)
  }, [transcript, inputText, webcamRef, onComplete, micStream])

  const pct = (remaining / DURATION) * 100
  const urgent = remaining <= 30 && phase === 'speaking'
  const accentColor = urgent ? 'var(--error)' : 'var(--accent)'

  return (
    <div className="space-y-5">
      {/* Topic */}
      <div className="glass-elevated rounded-[20px] p-5 text-center" style={{ borderColor: 'var(--accent-border)' }}>
        <p className="text-caption2 text-[var(--text-quaternary)] tracking-[0.08em] mb-2">YOUR TOPIC</p>
        <p className="font-display font-bold text-[17px] text-[var(--text-primary)] leading-snug">
          "{topic.text}"
        </p>
      </div>

      {phase !== 'done' && (
        <div className="flex flex-col items-center gap-5">
          {/* Timer ring */}
          <div className="relative flex items-center justify-center" style={{ width: 140, height: 140 }}>
            <svg width={140} height={140} className="absolute">
              <circle cx={70} cy={70} r={62} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={6} />
              <circle
                cx={70} cy={70} r={62}
                fill="none"
                stroke={accentColor}
                strokeWidth={6}
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 62}
                strokeDashoffset={(1 - pct / 100) * 2 * Math.PI * 62}
                style={{
                  transform: 'rotate(-90deg)',
                  transformOrigin: '50% 50%',
                  transition: 'stroke-dashoffset 1s linear',
                  filter: `drop-shadow(0 0 5px ${urgent ? 'rgba(255,69,58,0.6)' : 'rgba(108,111,253,0.5)'})`,
                }}
              />
            </svg>
            <div className="flex flex-col items-center">
              <span
                className={cn('font-mono font-black text-[32px] tabular-nums', urgent && 'animate-pulse')}
                style={{ color: accentColor }}
              >
                {fmt(remaining)}
              </span>
              <span className="text-[10px] font-semibold text-[var(--text-quaternary)] mt-0.5">
                {phase === 'prep' ? 'READY' : 'REMAINING'}
              </span>
            </div>
          </div>

          {/* Webcam + coaching (during speaking) */}
          {phase === 'speaking' && (
            <div className="w-full flex gap-3 items-start">
              <WebcamEmotionDetector
                ref={webcamRef}
                isActive
                showVideo
                onEmotionUpdate={(s) => setCurrentEmotion(s.dominant)}
              />
              <div className="flex-1">
                <CoachingHint emotion={currentEmotion} isActive />
              </div>
            </div>
          )}

          {phase === 'prep' && (
            <div className="text-center space-y-4">
              <p className="text-[13px] text-[var(--text-secondary)] max-w-[220px]">
                Think for a moment. When ready, press start and speak for 1 minute.
              </p>
              <button onClick={handleStart} className="btn btn-primary">
                <Play size={15} strokeWidth={2} />
                Start speaking
              </button>
            </div>
          )}

          {phase === 'speaking' && (
            <div className="w-full space-y-3">
              <div className="flex items-center justify-center gap-2.5">
                {isRecording ? (
                  <>
                    <div className="w-2 h-2 rounded-full bg-[var(--error)] animate-pulse" />
                    <span className="text-[12px] font-medium text-[var(--error)]">Recording</span>
                    {micStream && <VoiceWaveform stream={micStream} isActive className="rounded-lg" />}
                  </>
                ) : (
                  <>
                    <MicOff size={13} className="text-[var(--text-tertiary)]" strokeWidth={1.8} />
                    <span className="text-[12px] text-[var(--text-tertiary)]">Text mode</span>
                  </>
                )}
              </div>
              {/* Error / fallback notice */}
              {speechError && (
                <p className="text-[12px] text-[var(--warning)] leading-snug text-center px-2">{speechError}</p>
              )}

              {/* Live transcript while recording */}
              {isRecording && (
                <div
                  className="rounded-[14px] p-3.5 min-h-[72px] text-[14px] leading-relaxed"
                  style={{ background: 'var(--surface-1)', border: '1px solid var(--border-subtle)',
                    color: transcript ? 'var(--text-primary)' : 'var(--text-quaternary)' }}
                >
                  {transcript || 'Start speaking — your words will appear here…'}
                </div>
              )}

              {/* Text fallback when not recording */}
              {!isRecording && (
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type your speech here…"
                  className="input resize-none h-28"
                  style={{ borderRadius: 'var(--radius-lg)' }}
                />
              )}
              <button onClick={handleStop} className="btn btn-danger w-full">
                <Square size={13} strokeWidth={2} />
                Stop and submit
              </button>
            </div>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="text-center py-10 space-y-2">
          <div className="icon-container icon-xl mx-auto bg-[var(--success-muted)]">
            <Mic size={24} className="text-[var(--success)]" strokeWidth={1.8} />
          </div>
          <p className="font-display font-bold text-[18px] text-[var(--text-primary)] mt-4">Submitted</p>
          <p className="text-[13px] text-[var(--text-secondary)]">Analysing your performance…</p>
        </div>
      )}
    </div>
  )
}
