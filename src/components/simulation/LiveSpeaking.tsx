'use client'
import React, { useState, useRef, useCallback, useEffect, createRef } from 'react'
import { Mic, MicOff, Send, StopCircle, ChevronDown, ChevronUp, Bot, Volume2, VolumeX } from 'lucide-react'
import WebcamEmotionDetector, { type WebcamEmotionHandle } from '@/components/emotion/WebcamEmotionDetector'
import CoachingHint from '@/components/emotion/CoachingHint'
import VoiceWaveform from '@/components/ui/VoiceWaveform'
import { cn } from '@/lib/utils'
import { speak, stop as stopSpeech } from '@/lib/tts'
import type { ScenarioType, Difficulty, EmotionLabel, EmotionSnapshot } from '@/types'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

interface Props {
  scenarioType: ScenarioType
  difficulty: Difficulty
  onEnd: (transcript: string, emotionSnapshots: EmotionSnapshot[]) => void
}

export default function LiveSpeaking({ scenarioType, difficulty, onEnd }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [aiTyping, setAiTyping] = useState(false)
  const [currentEmotion, setCurrentEmotion] = useState<EmotionLabel>('neutral')
  const [showCamera, setShowCamera] = useState(true)
  const [micStream, setMicStream] = useState<MediaStream | null>(null)
  const [muted, setMuted] = useState(false)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const webcamRef = createRef<WebcamEmotionHandle>()
  const sessionStarted = useRef(false)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, aiTyping])

  // Kick off with AI opening line on mount (ref guard prevents double-fire in React Strict Mode)
  useEffect(() => {
    if (sessionStarted.current) return
    sessionStarted.current = true
    sendToAI('[SESSION_START] The user has arrived and is ready to begin.')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sendToAI = useCallback(async (userMessage: string, addToHistory = false) => {
    if (addToHistory) {
      setMessages((prev) => [...prev, { role: 'user', content: userMessage, timestamp: Date.now() }])
    }
    setAiTyping(true)
    try {
      const res = await fetch('/api/ai-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioType,
          difficulty,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          userMessage,
        }),
      })
      const json = await res.json()
      if (json.data?.message) {
        const aiText: string = json.data.message
        setMessages((prev) => [...prev, { role: 'assistant', content: aiText, timestamp: Date.now() }])
        // Speak the response in the character's voice
        speak(aiText, scenarioType, muted)
      } else if (json.error) {
        setMessages((prev) => [...prev, { role: 'assistant', content: `[${json.error}]`, timestamp: Date.now() }])
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Connection error. Please try again.', timestamp: Date.now() }])
    } finally {
      setAiTyping(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, scenarioType, difficulty])

  const startRecording = useCallback(() => {
    const SR: typeof SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      alert('Speech recognition not supported. Please use Chrome or type your response.')
      return
    }
    const recognition = new SR()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'
    recognition.onresult = async (event) => {
      const t = event.results[0]?.[0]?.transcript
      if (t) await sendToAI(t, true)
    }
    recognition.onend = () => { setIsRecording(false); setIsProcessing(false) }
    recognition.onerror = () => { setIsRecording(false); setIsProcessing(false) }
    recognition.start()
    ;(mediaRecorderRef as React.MutableRefObject<SpeechRecognition | null>).current = recognition
    setIsRecording(true)
  }, [sendToAI])

  const stopRecording = useCallback(() => {
    ;(mediaRecorderRef as React.MutableRefObject<SpeechRecognition | null>).current?.stop()
    setIsRecording(false)
  }, [])

  const handleTextSend = useCallback(async () => {
    if (!textInput.trim()) return
    const msg = textInput.trim()
    setTextInput('')
    await sendToAI(msg, true)
  }, [textInput, sendToAI])

  const handleEnd = useCallback(() => {
    stopSpeech()
    const transcript = messages.filter((m) => m.role === 'user').map((m) => m.content).join(' ')
    const snapshots = webcamRef.current?.getSnapshots() ?? []
    onEnd(transcript, snapshots)
  }, [messages, webcamRef, onEnd])

  // Stop speech when unmounting
  useEffect(() => () => { stopSpeech() }, [])

  return (
    <div className="space-y-3">
      {/* Top HUD: camera + coaching hint */}
      <div className="flex gap-3 items-start">
        {/* Webcam detector */}
        <div className="flex-shrink-0">
          <WebcamEmotionDetector
            ref={webcamRef}
            isActive={true}
            showVideo={showCamera}
            onEmotionUpdate={(s) => setCurrentEmotion(s.dominant)}
          />
          <button
            onClick={() => setShowCamera((v) => !v)}
            className="mt-1 text-[10px] text-gray-600 hover:text-gray-400 flex items-center gap-0.5 transition-colors"
          >
            {showCamera ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
            {showCamera ? 'Hide' : 'Show'} camera
          </button>
        </div>

        {/* Coaching hint + mute toggle */}
        <div className="flex-1 flex flex-col gap-2">
          <div className="flex items-center justify-end gap-2">
            {/* Mute toggle */}
            <button
              onClick={() => {
                const next = !muted
                setMuted(next)
                if (next) stopSpeech()
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] border transition-all text-[11px] font-semibold"
              style={{
                background: muted ? 'var(--surface-1)' : 'var(--accent-muted)',
                borderColor: muted ? 'var(--border-subtle)' : 'var(--accent-border)',
                color: muted ? 'var(--text-tertiary)' : '#a5b4fc',
              }}
            >
              {muted
                ? <><VolumeX size={12} strokeWidth={2} /> Muted</>
                : <><Volume2 size={12} strokeWidth={2} /> Voice on</>}
            </button>
          </div>
          <CoachingHint emotion={currentEmotion} isActive={!isProcessing} />
        </div>
      </div>

      {/* Chat messages */}
      <div
        ref={scrollRef}
        className="h-[380px] overflow-y-auto space-y-3 p-4 rounded-[20px]"
        style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)' }}
      >
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-[var(--text-quaternary)] text-[13px]">
            Starting session…
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={cn('flex gap-2.5', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            {m.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-[var(--accent-muted)] flex items-center justify-center flex-shrink-0 mt-0.5">
                <Bot size={13} className="text-[#a5b4fc]" strokeWidth={2} />
              </div>
            )}
            <div className={cn(
              'max-w-[76%] rounded-[18px] px-4 py-2.5 text-[14px] leading-relaxed',
              m.role === 'user'
                ? 'bg-[var(--accent)] text-white rounded-tr-sm'
                : 'text-[var(--text-secondary)] rounded-tl-sm'
            )}
            style={m.role === 'assistant' ? { background: 'var(--surface-2)', border: '1px solid var(--border-subtle)' } : {}}>
              {m.content}
            </div>
          </div>
        ))}
        {aiTyping && (
          <div className="flex gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[var(--accent-muted)] flex items-center justify-center flex-shrink-0">
              <Bot size={13} className="text-[#a5b4fc]" strokeWidth={2} />
            </div>
            <div className="rounded-[18px] rounded-tl-sm px-4 py-3"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--border-subtle)' }}>
              <div className="flex gap-1 items-center h-4">
                {[0,1,2].map((i) => (
                  <div key={i} className="w-1.5 h-1.5 bg-[var(--text-tertiary)] rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        {/* Waveform */}
        {isRecording && micStream && (
          <VoiceWaveform stream={micStream} isActive={isRecording} className="rounded-[10px] bg-[#0c0c14]" />
        )}

        {/* Text input */}
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleTextSend()}
            placeholder="Type or hold mic to speak…"
            disabled={isProcessing}
            className="input flex-1"
            style={{ borderRadius: 'var(--radius-lg)', padding: '10px 14px', fontSize: 14 }}
          />
          <button
            onClick={handleTextSend}
            disabled={!textInput.trim() || isProcessing}
            className="btn btn-glass"
            style={{ width: 40, height: 40, padding: 0, borderRadius: 'var(--radius-lg)' }}
          >
            <Send size={14} strokeWidth={2} />
          </button>
        </div>

        {/* Mic button */}
        <button
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          disabled={isProcessing}
          className={cn(
            'w-10 h-10 rounded-full flex items-center justify-center transition-all flex-shrink-0',
            isRecording ? 'mic-pulse' : '',
            isProcessing ? 'opacity-40 cursor-wait' : ''
          )}
          style={{ background: isRecording ? 'var(--error)' : 'var(--accent)' }}
        >
          {isRecording
            ? <MicOff size={16} className="text-white" strokeWidth={2} />
            : <Mic size={16} className="text-white" strokeWidth={2} />}
        </button>

        {/* End session — only enabled once the user has actually spoken */}
        <button
          onClick={handleEnd}
          disabled={messages.filter((m) => m.role === 'user').length === 0}
          className="btn btn-danger btn-sm"
          title={messages.filter((m) => m.role === 'user').length === 0 ? 'Say something first' : 'End session'}
        >
          <StopCircle size={13} strokeWidth={2} /> End
        </button>
      </div>

      {isProcessing && (
        <div className="flex items-center gap-2 text-[12px] text-[#a5b4fc] justify-center py-1">
          <div className="spinner" style={{ width: 12, height: 12 }} />
          Transcribing…
        </div>
      )}
    </div>
  )
}
