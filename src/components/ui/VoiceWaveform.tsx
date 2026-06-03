'use client'
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  stream: MediaStream | null
  isActive: boolean
  className?: string
}

export default function VoiceWaveform({ stream, isActive, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    if (!stream || !isActive) {
      if (animRef.current) cancelAnimationFrame(animRef.current)
      return
    }
    const audioCtx = new AudioContext()
    ctxRef.current = audioCtx
    const analyser = audioCtx.createAnalyser()
    analyser.fftSize = 128
    analyserRef.current = analyser
    const source = audioCtx.createMediaStreamSource(stream)
    source.connect(analyser)

    const bufLen = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufLen)
    const canvas = canvasRef.current
    if (!canvas) return
    const canvasCtx = canvas.getContext('2d')!

    const draw = () => {
      animRef.current = requestAnimationFrame(draw)
      analyser.getByteFrequencyData(dataArray)
      const W = canvas.width
      const H = canvas.height
      canvasCtx.clearRect(0, 0, W, H)

      const barW = (W / bufLen) * 2.5
      let x = 0
      for (let i = 0; i < bufLen; i++) {
        const v = dataArray[i] / 255
        const barH = v * H * 0.8
        const alpha = 0.4 + v * 0.6
        canvasCtx.fillStyle = `rgba(129,140,248,${alpha})`
        canvasCtx.beginPath()
        canvasCtx.roundRect(x, H - barH, Math.max(1, barW - 1), barH, 2)
        canvasCtx.fill()
        x += barW + 1
      }
    }
    draw()

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
      audioCtx.close()
    }
  }, [stream, isActive])

  return (
    <canvas
      ref={canvasRef}
      width={200}
      height={32}
      className={cn('rounded-lg', className)}
    />
  )
}
