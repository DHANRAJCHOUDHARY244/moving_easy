import { getAuthUser } from '@/lib/auth'
import { createServiceClient } from '@/lib/db'
import { mapNotificationRow } from '@/lib/notification-styles'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const POLL_MS = 2000
const HEARTBEAT_MS = 15000

function sseEncode(event, data) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

export async function GET() {
  const user = await getAuthUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const userId = user.id
  const encoder = new TextEncoder()
  let closed = false
  let cursor = null // ISO created_at of last emitted (or seed) row
  let emittedIds = new Set()
  let pollTimer = null
  let heartbeatTimer = null

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event, data) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(sseEncode(event, data)))
        } catch {
          closed = true
        }
      }

      send('ready', { userId, at: new Date().toISOString() })

      const db = createServiceClient()

      try {
        const { data: newest } = await db
          .from('notifications')
          .select('id, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (newest?.created_at) {
          cursor = newest.created_at
          emittedIds.add(newest.id)
        }
      } catch {
        // start without cursor
      }

      const poll = async () => {
        if (closed) return
        try {
          let query = db
            .from('notifications')
            .select(
              'id, type, title, content, link, job_id, is_read, created_at',
            )
            .eq('user_id', userId)
            .order('created_at', { ascending: true })
            .limit(25)

          if (cursor) query = query.gte('created_at', cursor)

          const { data, error } = await query
          if (error) {
            send('error', { message: error.message })
            return
          }

          for (const row of data ?? []) {
            if (emittedIds.has(row.id)) continue
            emittedIds.add(row.id)
            if (emittedIds.size > 200) {
              emittedIds = new Set([...emittedIds].slice(-100))
            }
            send('notification', mapNotificationRow(row))
            if (!cursor || row.created_at >= cursor) cursor = row.created_at
          }
        } catch (err) {
          send('error', { message: err?.message || 'poll failed' })
        }
      }

      await poll()
      pollTimer = setInterval(poll, POLL_MS)
      heartbeatTimer = setInterval(() => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`))
        } catch {
          closed = true
        }
      }, HEARTBEAT_MS)
    },
    cancel() {
      closed = true
      if (pollTimer) clearInterval(pollTimer)
      if (heartbeatTimer) clearInterval(heartbeatTimer)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
