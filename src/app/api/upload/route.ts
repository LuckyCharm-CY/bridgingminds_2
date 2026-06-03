import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('video') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const maxSize = 100 * 1024 * 1024 // 100MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large (max 100MB)' }, { status: 413 })
    }

    const allowed = ['video/mp4', 'video/webm', 'video/quicktime']
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type' }, { status: 415 })
    }

    // In production: upload to Supabase Storage / S3
    // const { data, error } = await supabase.storage.from('videos').upload(`${userId}/${file.name}`, file)
    const mockUrl = `/uploads/${crypto.randomUUID()}-${file.name}`

    return NextResponse.json({
      data: {
        url: mockUrl,
        name: file.name,
        size: file.size,
        type: file.type,
      },
    })
  } catch (err) {
    console.error('[upload]', err)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
