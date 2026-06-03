'use client'
import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react'
import { Meh, Smile, Frown, Angry, AlertCircle, ThumbsDown, Zap, TrendingUp, AlertTriangle, VideoOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EmotionLabel, EmotionSnapshot } from '@/types'

export interface WebcamEmotionHandle {
  getSnapshots: () => EmotionSnapshot[]
  isReady: boolean
}

interface Props {
  isActive: boolean
  showVideo?: boolean
  onEmotionUpdate?: (snapshot: EmotionSnapshot) => void
  className?: string
}

const EMOTION_CONFIG: Record<EmotionLabel, { icon: typeof Meh; label: string; color: string; bg: string }> = {
  neutral:   { icon: Meh,          label: 'Neutral',    color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
  happy:     { icon: Smile,        label: 'Happy',      color: '#fbbf24', bg: 'rgba(251,191,36,0.12)'  },
  sad:       { icon: Frown,        label: 'Sad',        color: '#60a5fa', bg: 'rgba(96,165,250,0.12)'  },
  angry:     { icon: Angry,        label: 'Tense',      color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
  fearful:   { icon: AlertCircle,  label: 'Nervous',    color: '#c084fc', bg: 'rgba(192,132,252,0.12)' },
  disgusted: { icon: ThumbsDown,   label: 'Disengaged', color: '#6ee7b7', bg: 'rgba(110,231,183,0.12)' },
  surprised: { icon: Zap,          label: 'Alert',      color: '#fb923c', bg: 'rgba(251,146,60,0.12)'  },
  confident: { icon: TrendingUp,   label: 'Confident',  color: '#818cf8', bg: 'rgba(129,140,248,0.12)' },
  nervous:   { icon: AlertTriangle,label: 'Nervous',    color: '#f59e0b', bg: 'rgba(245,158,11,0.12)'  },
}

// Map face-api.js expressions to our EmotionLabel type
function mapExpression(expressions: Record<string, number>): EmotionLabel {
  const sorted = Object.entries(expressions).sort((a, b) => b[1] - a[1])
  const top = sorted[0]?.[0]
  const map: Record<string, EmotionLabel> = {
    neutral: 'neutral', happy: 'happy', sad: 'sad',
    angry: 'angry', fearful: 'fearful', disgusted: 'disgusted', surprised: 'surprised',
  }
  // Infer confident from happy + neutral combination
  const conf = (expressions.happy ?? 0) + (expressions.neutral ?? 0) * 0.5
  const nerv = (expressions.fearful ?? 0) + (expressions.sad ?? 0) * 0.5
  if (conf > 0.7) return 'confident'
  if (nerv > 0.5) return 'nervous'
  return map[top] ?? 'neutral'
}

// ─── Component ────────────────────────────────────────────────────────────────

const WebcamEmotionDetector = forwardRef<WebcamEmotionHandle, Props>(
  ({ isActive, showVideo = true, onEmotionUpdate, className }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const intervalRef = useRef<NodeJS.Timeout | null>(null)
    const snapshotsRef = useRef<EmotionSnapshot[]>([])
    const faceApiRef = useRef<typeof import('face-api.js') | null>(null)

    const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error' | 'no-camera'>('idle')
    const [cameraReason, setCameraReason] = useState<'denied' | 'notfound' | 'inuse' | 'unsupported' | 'other'>('other')
    const [currentEmotion, setCurrentEmotion] = useState<EmotionLabel>('neutral')
    const [confidence, setConfidence] = useState(0)
    const [faceDetected, setFaceDetected] = useState(false)

    useImperativeHandle(ref, () => ({
      getSnapshots: () => snapshotsRef.current,
      isReady: status === 'ready',
    }))

    // Load face-api.js models
    const loadModels = useCallback(async () => {
      setStatus('loading')
      try {
        const faceapi = await import('face-api.js')
        faceApiRef.current = faceapi
        const MODEL_URL = '/models'
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
        ])
        setStatus('ready')
      } catch (err) {
        console.error('[face-api] model load failed:', err)
        setStatus('error')
      }
    }, [])

    // Start webcam
    const startCamera = useCallback(async () => {
      // Check if mediaDevices is available (requires HTTPS or localhost)
      if (!navigator.mediaDevices?.getUserMedia) {
        console.warn('[camera] mediaDevices not available — requires HTTPS or localhost')
        setCameraReason('unsupported')
        setStatus('no-camera')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
          audio: false,
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
      } catch (err) {
        const name = (err as Error).name
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setCameraReason('denied')
        } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
          setCameraReason('notfound')
        } else if (name === 'NotReadableError') {
          setCameraReason('inuse')
        } else {
          setCameraReason('other')
        }
        console.warn('[camera]', name, err)
        setStatus('no-camera')
      }
    }, [])

    const retryCamera = useCallback(() => {
      setStatus(faceApiRef.current ? 'ready' : 'loading')
      startCamera()
    }, [startCamera])

    // Detection loop
    const startDetection = useCallback(() => {
      const faceapi = faceApiRef.current
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!faceapi || !video || !canvas) return

      intervalRef.current = setInterval(async () => {
        if (video.readyState < 2) return
        try {
          const detections = await faceapi
            .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.3 }))
            .withFaceExpressions()

          if (!detections) {
            setFaceDetected(false)
            // Clear canvas
            const ctx = canvas.getContext('2d')
            ctx?.clearRect(0, 0, canvas.width, canvas.height)
            return
          }

          setFaceDetected(true)
          const { expressions, detection } = detections
          const expMap = expressions as unknown as Record<string, number>
          const dominant = mapExpression(expMap)
          const topScore = Math.max(...Object.values(expMap))

          setCurrentEmotion(dominant)
          setConfidence(Math.round(topScore * 100))

          // Build snapshot
          const allLabels: EmotionLabel[] = ['neutral','happy','sad','angry','fearful','disgusted','surprised','confident','nervous']
          const scores = {} as Record<EmotionLabel, number>
          for (const l of allLabels) scores[l] = expMap[l] ?? 0

          const snapshot: EmotionSnapshot = {
            timestamp: Date.now(),
            dominant,
            scores,
          }
          snapshotsRef.current.push(snapshot)
          if (snapshotsRef.current.length > 300) snapshotsRef.current.shift()
          onEmotionUpdate?.(snapshot)

          // Draw box on canvas
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            const { x, y, width, height } = detection.box
            const cfg = EMOTION_CONFIG[dominant]
            ctx.strokeStyle = cfg.color
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.roundRect(x, y, width, height, 6)
            ctx.stroke()
            // Label
            ctx.fillStyle = cfg.color
            ctx.font = 'bold 12px Inter, sans-serif'
            ctx.fillText(`${cfg.label} ${Math.round(topScore * 100)}%`, x, y - 6)
          }
        } catch {}
      }, 500)
    }, [onEmotionUpdate])

    // Lifecycle
    useEffect(() => {
      if (!isActive) return
      loadModels().then(startCamera)
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current)
        streamRef.current?.getTracks().forEach((t) => t.stop())
      }
    }, [isActive, loadModels, startCamera])

    useEffect(() => {
      if (status === 'ready' && isActive) startDetection()
    }, [status, isActive, startDetection])

    const cfg = EMOTION_CONFIG[currentEmotion]

    if (!isActive) return null

    // If camera unavailable, show the reason + a retry so the user can fix it
    if (status === 'no-camera') {
      const REASON: Record<typeof cameraReason, string> = {
        denied: 'Camera blocked — click the camera icon in your browser address bar, choose Allow, then retry.',
        notfound: 'No camera found on this device.',
        inuse: 'Camera is in use by another app (Zoom, Photo Booth, etc.). Close it and retry.',
        unsupported: 'Camera needs a secure page (https or localhost).',
        other: 'Couldn\'t start the camera.',
      }
      return (
        <div
          className="flex flex-col items-center gap-2 px-3 py-3 rounded-[12px] border w-[130px]"
          style={{ background: 'var(--surface-1)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-1.5" style={{ color: 'var(--text-tertiary)', fontSize: 11 }}>
            <VideoOff size={12} strokeWidth={1.8} />
            <span className="font-semibold">No camera</span>
          </div>
          <p className="text-[10px] leading-snug text-center" style={{ color: 'var(--text-quaternary)' }}>
            {REASON[cameraReason]}
          </p>
          <button
            onClick={retryCamera}
            className="text-[10px] font-semibold px-2.5 py-1 rounded-[8px] border transition-colors"
            style={{ borderColor: 'var(--accent-border)', color: '#a5b4fc', background: 'var(--accent-muted)' }}
          >
            Retry camera
          </button>
        </div>
      )
    }

    return (
      <div className={cn('flex flex-col items-center gap-2', className)}>
        {/* Camera feed */}
        {showVideo && (
          <div
            className="relative w-[130px] h-[98px] rounded-[12px] overflow-hidden"
            style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)' }}
          >
            <video
              ref={videoRef}
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full scale-x-[-1] pointer-events-none"
            />
            {status === 'loading' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5"
                style={{ background: 'rgba(0,0,0,0.7)', fontSize: 10, color: 'var(--text-tertiary)' }}>
                <div className="spinner" style={{ width: 14, height: 14 }} />
                Loading…
              </div>
            )}
            {status === 'ready' && !faceDetected && (
              <div className="absolute bottom-1 left-0 right-0 text-center"
                style={{ fontSize: 9, color: 'var(--text-quaternary)' }}>
                No face detected
              </div>
            )}
            {status === 'ready' && (
              <div className="absolute top-1.5 left-1.5 text-[8px] font-bold tracking-widest uppercase"
                style={{ color: 'rgba(255,255,255,0.3)' }}>
                Mirror
              </div>
            )}
          </div>
        )}

        {/* Emotion badge */}
        {status === 'ready' && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all duration-500"
            style={{ background: cfg.bg, borderColor: cfg.color + '35', color: cfg.color, fontSize: 11, fontWeight: 600 }}
          >
            <cfg.icon size={10} strokeWidth={2.5} />
            <span>{cfg.label}</span>
            {faceDetected && <span style={{ opacity: 0.6 }}>{confidence}%</span>}
          </div>
        )}

        {!showVideo && status === 'loading' && (
          <div className="flex items-center gap-1.5" style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
            <div className="spinner" style={{ width: 12, height: 12 }} />
            Loading…
          </div>
        )}
      </div>
    )
  }
)

WebcamEmotionDetector.displayName = 'WebcamEmotionDetector'
export default WebcamEmotionDetector
