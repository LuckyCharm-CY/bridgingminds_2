'use client'
import { useCallback, useRef, useState } from 'react'
import { Upload, Video, X, CheckCircle2, Loader2 } from 'lucide-react'
import Button from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface UploadedFile {
  name: string
  size: number
  url: string
}

interface Props {
  onUploaded: (file: UploadedFile) => void
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function VideoUpload({ onUploaded }: Props) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('video/')) {
      alert('Please upload a video file')
      return
    }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('video', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const json = await res.json()
      if (json.data) {
        setUploaded(json.data)
        onUploaded(json.data)
      } else {
        alert(json.error ?? 'Upload failed')
      }
    } finally {
      setUploading(false)
    }
  }, [onUploaded])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  if (uploaded) {
    return (
      <div className="flex items-center gap-3 p-4 rounded-xl bg-green-900/20 border border-green-800/40">
        <CheckCircle2 size={20} className="text-green-400 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium truncate">{uploaded.name}</p>
          <p className="text-xs text-gray-400">{formatSize(uploaded.size)}</p>
        </div>
        <button onClick={() => setUploaded(null)} className="text-gray-500 hover:text-white transition-colors">
          <X size={16} />
        </button>
      </div>
    )
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={cn(
        'cursor-pointer rounded-2xl border-2 border-dashed p-12 text-center transition-all',
        dragging
          ? 'border-brand-500 bg-brand-600/10'
          : 'border-surface-border hover:border-gray-600 bg-surface-card'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
      {uploading ? (
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={40} className="text-brand-500 animate-spin" />
          <p className="text-gray-400 text-sm">Uploading...</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-surface-border flex items-center justify-center">
            <Video size={28} className="text-gray-400" />
          </div>
          <div>
            <p className="text-white font-medium">Drop your video here</p>
            <p className="text-gray-500 text-sm mt-1">or click to browse · MP4, WebM, MOV · max 100MB</p>
          </div>
          <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }}>
            <Upload size={14} /> Browse File
          </Button>
        </div>
      )}
    </div>
  )
}
