import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'

export async function GET(req) {
  const user = await getAuthUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
  }

  const conversationId = req.nextUrl.searchParams.get('conversationId')
  if (!conversationId) {
    return NextResponse.json({ error: 'conversationId required' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, customer_id, carrier_id')
    .eq('id', conversationId)
    .maybeSingle()

  if (!conv || (conv.customer_id !== user.id && conv.carrier_id !== user.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })

  if (error) return serverError('chat/messages GET', error)
  return NextResponse.json({ messages: data ?? [] })
}

export async function POST(req) {
  const user = await getAuthUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const conversationId = body.conversationId
  const content = String(body.content || '').trim()
  if (!conversationId || !content) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, customer_id, carrier_id')
    .eq('id', conversationId)
    .maybeSingle()

  if (!conv || (conv.customer_id !== user.id && conv.carrier_id !== user.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content,
    })
    .select()
    .single()

  if (error) return serverError('chat/messages POST', error)

  // Replace former notify_chat_message DB trigger
  const recipientId =
    conv.customer_id === user.id ? conv.carrier_id : conv.customer_id
  if (recipientId) {
    const { notify } = await import('@/lib/notifications')
    await notify(recipientId, {
      type: 'chat_message',
      title: 'New message',
      content: content.slice(0, 120),
      link: `/dashboard/messages?c=${conversationId}`,
      conversationId,
      messageId: data.id,
    })
  }

  return NextResponse.json({ message: data })
}