'use client'
import { useState, useCallback, useRef, useEffect } from 'react'
import { Send, StopCircle, Bot, User, Mic, MicOff, FileText, ChevronDown, ChevronUp, Clock } from 'lucide-react'
import type { DebateRoom as TDebateRoom } from '@/types'
import { cn } from '@/lib/utils'
import { speak, stop as stopSpeech } from '@/lib/tts'

const DEBATE_SECONDS = 300 // 5 minutes

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${sec.toString().padStart(2, '0')}`
}

interface Props {
  room: TDebateRoom
  currentUserId: string
  prepNotes?: string
  onEnd: () => void
}

interface ChatMsg {
  participantId: string
  username: string
  content: string
  isAI: boolean
  ts: number
}

export default function DebateRoom({ room, currentUserId, prepNotes, onEnd }: Props) {
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [inputText, setInputText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [showNotes, setShowNotes] = useState(false)
  const [timeLeft, setTimeLeft] = useState(DEBATE_SECONDS)
  const scrollRef = useRef<HTMLDivElement>(null)
  const recogRef = useRef<SpeechRecognition | null>(null)

  // Find MY participant and the AI opponent correctly
  const myP = room.participants.find((p) => p.userId === currentUserId)
  // AI opponent: find by isAI flag first, then fallback to "not me"
  const aiOpponent = room.participants.find((p) => p.isAI)
  const hasAI = Boolean(aiOpponent)
  const sideColor = myP?.side === 'for' ? 'var(--success)' : 'var(--error)'

  // ── Debate countdown ───────────────────────────────────────
  useEffect(() => {
    if (timeLeft <= 0) { onEnd(); return }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => clearTimeout(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, submitting])

  useEffect(() => () => { stopSpeech() }, [])

  // ── Mic ────────────────────────────────────────────────────
  const startRecording = useCallback(() => {
    const SR: typeof SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { alert('Speech recognition not supported. Please use Chrome.'); return }
    const r = new SR()
    r.continuous = true
    r.interimResults = true
    r.lang = 'en-US'
    const finals: string[] = []
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finals.push(e.results[i][0].transcript)
      }
      const lastResult = e.results[e.results.length - 1]
      const interimText = lastResult && !lastResult.isFinal ? ' ' + (lastResult[0]?.transcript ?? '') : ''
      setInputText((finals.join(' ') + interimText).trim())
    }
    r.onend = () => setIsRecording(false)
    r.onerror = () => setIsRecording(false)
    r.start()
    recogRef.current = r
    setIsRecording(true)
  }, [])

  const stopRecording = useCallback(() => {
    recogRef.current?.stop()
    setIsRecording(false)
  }, [])

  // ── Send argument → AI responds ────────────────────────────
  const sendArgument = useCallback(async () => {
    if (!inputText.trim() || submitting) return
    const content = inputText.trim()
    setInputText('')
    if (isRecording) stopRecording()

    // Add user message immediately
    setMessages((prev) => [...prev, {
      participantId: currentUserId,
      username: myP?.username ?? 'You',
      content,
      isAI: false,
      ts: Date.now(),
    }])

    // Always try to get AI response if there's an AI in the room
    if (hasAI) {
      setSubmitting(true)
      try {
        const res = await fetch('/api/ai-response', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scenarioType: 'debate_opponent',
            difficulty: 'medium',
            history: messages.map((m) => ({ role: m.isAI ? 'assistant' : 'user', content: m.content })),
            userMessage: content,
            topic: room.topic,
          }),
        })
        const json = await res.json()
        if (json.data?.message) {
          const aiReply: string = json.data.message
          setMessages((prev) => [...prev, {
            participantId: aiOpponent?.userId ?? 'ai-opponent',
            username: aiOpponent?.username ?? 'AI Opponent',
            content: aiReply,
            isAI: true,
            ts: Date.now(),
          }])
          speak(aiReply, 'debate_opponent')
        } else if (json.error) {
          // Show the error as a system note so user knows why
          setMessages((prev) => [...prev, {
            participantId: 'system',
            username: 'System',
            content: `⚠ AI response failed: ${json.error}`,
            isAI: true,
            ts: Date.now(),
          }])
        }
      } catch (err) {
        console.error('[debate] AI response error:', err)
      } finally {
        setSubmitting(false)
      }
    }
  }, [inputText, submitting, isRecording, messages, currentUserId, myP, hasAI, aiOpponent, stopRecording])

  const urgent = timeLeft <= 60
  const pct = (timeLeft / DEBATE_SECONDS) * 100

  return (
    <div className="space-y-4 animate-in">

      {/* Header: topic + timer */}
      <div className="glass-elevated rounded-[20px] p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          {/* Side badges */}
          <div className="flex flex-wrap items-center gap-2">
            {room.participants.map((p) => (
              <div key={p.userId} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: p.side === 'for' ? 'var(--success)' : 'var(--error)' }} />
                <span className="text-[12px] font-medium text-[var(--text-secondary)]">{p.username}</span>
                <span className={cn('badge text-[9px]', p.side === 'for' ? 'badge-success' : 'badge-error')}>
                  {p.side === 'for' ? 'FOR' : 'AGAINST'}
                </span>
              </div>
            ))}
          </div>

          {/* Live badge */}
          <div className="badge badge-accent flex-shrink-0">Live</div>
        </div>

        {/* Timer bar with time label */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <Clock size={11} strokeWidth={2} style={{ color: urgent ? 'var(--error)' : 'var(--warning)' }} className={urgent ? 'animate-pulse' : ''} />
              <span className="text-[11px] font-semibold text-[var(--text-tertiary)]">Debate time</span>
            </div>
            <span
              className={cn('font-mono font-black text-[20px] tabular-nums leading-none', urgent && 'animate-pulse')}
              style={{ color: urgent ? 'var(--error)' : 'var(--warning)' }}
            >
              {fmt(timeLeft)}
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${pct}%`,
                background: urgent ? 'var(--error)' : 'var(--warning)',
                transition: 'width 1s linear',
                boxShadow: urgent ? '0 0 8px rgba(255,69,58,0.5)' : '0 0 6px rgba(255,159,10,0.4)',
              }}
            />
          </div>
        </div>

        <p className="font-display font-bold text-[15px] text-[var(--text-primary)] leading-snug">
          "{room.topic}"
        </p>
        {myP && (
          <p className="text-[12px] text-[var(--text-tertiary)] mt-1.5">
            You are arguing{' '}
            <span className="font-bold" style={{ color: sideColor }}>
              {myP.side === 'for' ? 'FOR' : 'AGAINST'}
            </span>{' '}
            this motion
          </p>
        )}
        {urgent && (
          <p className="text-[11px] font-semibold mt-2 animate-pulse" style={{ color: 'var(--error)' }}>
            Under 1 minute — make your closing statement!
          </p>
        )}
      </div>

      {/* Prep notes toggle */}
      {prepNotes?.trim() && (
        <>
          <button
            onClick={() => setShowNotes((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-[14px] border text-left transition-all"
            style={{ background: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2">
              <FileText size={13} className="text-[#a5b4fc]" strokeWidth={2} />
              <span className="text-[13px] font-semibold text-[var(--text-secondary)]">Your prep notes</span>
            </div>
            {showNotes
              ? <ChevronUp size={14} className="text-[var(--text-tertiary)]" />
              : <ChevronDown size={14} className="text-[var(--text-tertiary)]" />}
          </button>
          {showNotes && (
            <div
              className="px-4 py-3 rounded-[14px] border text-[13px] whitespace-pre-wrap leading-relaxed"
              style={{ background: 'var(--surface-1)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              {prepNotes}
            </div>
          )}
        </>
      )}

      {/* Chat */}
      <div
        ref={scrollRef}
        className="overflow-y-auto space-y-3 p-4 rounded-[20px]"
        style={{ height: 280, background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)' }}
      >
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center text-[13px] text-[var(--text-quaternary)]">
            State your opening argument — the AI will respond.
          </div>
        )}
        {messages.map((m, i) => {
          const isMe = m.participantId === currentUserId
          const isSystem = m.participantId === 'system'
          if (isSystem) return (
            <div key={i} className="text-center text-[11px] text-[var(--text-quaternary)] py-1">{m.content}</div>
          )
          return (
            <div key={i} className={cn('flex gap-2.5', isMe ? 'justify-end' : 'justify-start')}>
              {!isMe && (
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(244,114,182,0.12)' }}>
                  {m.isAI
                    ? <Bot size={13} style={{ color: '#f9a8d4' }} strokeWidth={2} />
                    : <User size={13} style={{ color: '#f9a8d4' }} strokeWidth={2} />}
                </div>
              )}
              <div
                className={cn('max-w-[76%] rounded-[18px] px-4 py-2.5 text-[14px] leading-relaxed',
                  isMe ? 'rounded-tr-sm text-white' : 'rounded-tl-sm text-[var(--text-secondary)]')}
                style={isMe
                  ? { background: 'var(--accent)' }
                  : { background: 'var(--surface-2)', border: '1px solid var(--border-subtle)' }}
              >
                {!isMe && <p className="text-[10px] font-semibold mb-1 text-[var(--text-tertiary)]">{m.username}</p>}
                {m.content}
              </div>
            </div>
          )
        })}
        {submitting && (
          <div className="flex gap-2.5">
            <div className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(244,114,182,0.12)' }}>
              <Bot size={13} style={{ color: '#f9a8d4' }} strokeWidth={2} />
            </div>
            <div className="rounded-[18px] rounded-tl-sm px-4 py-3"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--border-subtle)' }}>
              <div className="flex gap-1">
                {[0,1,2].map((i) => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full animate-bounce"
                    style={{ background: 'var(--text-tertiary)', animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div
        className="rounded-[18px] overflow-hidden"
        style={{ border: `1px solid ${isRecording ? 'var(--error)' : 'var(--border-base)'}`,
          boxShadow: isRecording ? '0 0 0 3px rgba(255,69,58,0.12)' : 'none',
          transition: 'border-color 0.2s, box-shadow 0.2s',
          background: 'var(--surface-2)',
        }}
      >
        {/* Recording banner inside box */}
        {isRecording && (
          <div className="flex items-center gap-2 px-3 py-2 border-b"
            style={{ borderColor: 'rgba(255,69,58,0.2)', background: 'var(--error-muted)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--error)] animate-pulse" />
            <span className="text-[11px] font-semibold text-[var(--error)]">
              Recording — speak your argument, it transcribes here in real time
            </span>
          </div>
        )}

        {/* Textarea — grows with content so full transcript is always visible */}
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            // Ctrl/Cmd+Enter sends; plain Enter just adds newline
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sendArgument()
          }}
          placeholder={isRecording ? 'Listening… your words will appear here' : 'Type your argument… (⌘Enter to send)'}
          rows={3}
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            resize: 'vertical',
            padding: '12px 14px',
            fontSize: 14,
            lineHeight: 1.55,
            color: 'var(--text-primary)',
            fontFamily: 'Inter, sans-serif',
            minHeight: 76,
            maxHeight: 180,
          }}
          className="placeholder:text-[var(--text-quaternary)]"
        />

        {/* Action row inside the box */}
        <div className="flex items-center justify-between px-3 py-2 border-t"
          style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-quaternary)]">
            {inputText.trim()
              ? <span>{inputText.trim().split(/\s+/).filter(Boolean).length} words</span>
              : <span>Speak or type your argument</span>}
          </div>
          <div className="flex items-center gap-2">
            {/* Mic toggle */}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={submitting}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border transition-all text-[12px] font-semibold"
              style={{
                background: isRecording ? 'var(--error)' : 'var(--surface-1)',
                border: `1px solid ${isRecording ? 'rgba(255,69,58,0.4)' : 'var(--border-base)'}`,
                color: isRecording ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {isRecording ? <><MicOff size={12} strokeWidth={2} /> Stop mic</> : <><Mic size={12} strokeWidth={2} /> Mic</>}
            </button>

            {/* Send */}
            <button
              onClick={sendArgument}
              disabled={!inputText.trim() || submitting}
              className="btn btn-primary btn-sm"
            >
              <Send size={12} strokeWidth={2} /> Send
            </button>

            {/* End debate */}
            <button onClick={() => { stopSpeech(); onEnd() }} className="btn btn-danger btn-sm">
              <StopCircle size={12} strokeWidth={2} /> End
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
