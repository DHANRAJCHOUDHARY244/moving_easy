import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { mapNotificationRow } from '@/lib/notification-styles'
import { serverError } from '@/lib/api-errors'

// GET /api/notifications?limit=30&offset=0&unreadOnly=0
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 30))
  const offset = Math.max(0, Number(searchParams.get('offset')) || 0)
  const unreadOnly = searchParams.get('unreadOnly') === '1'

  const supabase = await createClient()

  let listQuery = supabase
    .from('notifications')
    .select(
      'id, type, title, content, link, job_id, is_read, created_at',
      { count: 'exact' },
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (unreadOnly) listQuery = listQuery.eq('is_read', false)

  const [{ data, error, count }, { count: unreadCount, error: unreadError }] =
    await Promise.all([
      listQuery,
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false),
    ])

  if (error) return serverError('notifications/list', error)
  if (unreadError) return serverError('notifications/unread', unreadError)

  return NextResponse.json({
    items: (data ?? []).map(mapNotificationRow),
    total: count ?? 0,
    unreadCount: unreadCount ?? 0,
    limit,
    offset,
  })
}
