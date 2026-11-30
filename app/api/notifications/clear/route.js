import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'
import { emitToUser } from '@/lib/realtime'

/**
 * Soft-delete notifications for the current user.
 * POST { all: true } | { readOnly: true } | { notificationIds: string[] }
 */
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const db = await createClient()

  let query = db.from('notifications').delete().eq('user_id', user.id)

  if (body.all) {
    // wipe all for this user
  } else if (body.readOnly) {
    query = query.eq('is_read', true)
  } else if (Array.isArray(body.notificationIds) && body.notificationIds.length) {
    query = query.in('id', body.notificationIds.slice(0, 200))
  } else {
    return NextResponse.json(
      { error: 'Provide all, readOnly, or notificationIds' },
      { status: 400 },
    )
  }

  const { error, count } = await query
  if (error) return serverError('notifications/clear', error)

  emitToUser(user.id, 'notifications:cleared', {
    all: !!body.all,
    readOnly: !!body.readOnly,
    ids: body.notificationIds || null,
  })

  return NextResponse.json({ ok: true, cleared: count ?? null })
}
