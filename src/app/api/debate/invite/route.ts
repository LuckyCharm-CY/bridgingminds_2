import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAIDebateRoom } from '@/lib/debate/matchmaking'
import type { DebateRoom } from '@/types'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { invitedEmail, topic } = await req.json() as { invitedEmail: string; topic?: string }
    if (!invitedEmail) return NextResponse.json({ error: 'invitedEmail required' }, { status: 400 })

    // Create a debate room in Supabase
    const username = user.user_metadata?.username ?? user.email?.split('@')[0] ?? 'Player'
    const localRoom: DebateRoom = createAIDebateRoom(user.id, username, 'medium') as DebateRoom

    const roomTopic = topic ?? localRoom.topic

    // Persist room to DB
    const { data: dbRoom, error: roomErr } = await supabase
      .from('debate_rooms')
      .insert({ topic: roomTopic, status: 'waiting', created_by: user.id })
      .select()
      .single()

    if (roomErr) throw roomErr

    // Add the inviter as a participant (FOR side)
    await supabase.from('debate_participants').insert({
      room_id: dbRoom.id,
      user_id: user.id,
      username,
      side: 'for',
      is_ai: false,
    })

    // Create invite record
    const { data: invite, error: invErr } = await supabase
      .from('debate_invites')
      .insert({
        room_id: dbRoom.id,
        invited_by: user.id,
        invited_email: invitedEmail,
      })
      .select()
      .single()

    if (invErr) throw invErr

    const joinUrl = `${process.env.NEXT_PUBLIC_APP_URL}/join/${invite.invite_code}`

    return NextResponse.json({
      data: {
        inviteCode: invite.invite_code,
        joinUrl,
        roomId: dbRoom.id,
        topic: roomTopic,
      },
    })
  } catch (err) {
    console.error('[debate/invite]', err)
    return NextResponse.json({ error: 'Failed to create invite' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const code = new URL(req.url).searchParams.get('code')
  if (!code) return NextResponse.json({ error: 'code required' }, { status: 400 })

  const supabase = createClient()
  const { data: invite, error } = await supabase
    .from('debate_invites')
    .select('*, debate_rooms(*), profiles:invited_by(username)')
    .eq('invite_code', code)
    .single()

  if (error || !invite) return NextResponse.json({ error: 'Invite not found' }, { status: 404 })
  if (invite.status === 'accepted') return NextResponse.json({ error: 'Invite already used' }, { status: 410 })
  if (new Date(invite.expires_at) < new Date()) return NextResponse.json({ error: 'Invite expired' }, { status: 410 })

  return NextResponse.json({ data: invite })
}
