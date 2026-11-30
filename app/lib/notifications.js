import { getDb } from '@/lib/db'
import { mapNotificationRow } from '@/lib/notification-styles'
import {
  emitToUser,
  emitRefresh,
  shouldAutoRefresh,
} from '@/lib/realtime'

// In-app notification (the bell / avatar menu). Never throws: a failed
// notification must not fail the action that caused it.
//   type:  'new_quote' | 'quote_accepted' | 'booking_completed' |
//          'booking_cancelled' | 'job_cancelled' | 'chat_message' | 'new_review'
export async function notify(
  userId,
  {
    type,
    title,
    content = null,
    link = null,
    jobId = null,
    conversationId = null,
    messageId = null,
  },
) {
  if (!userId) return
  const db = getDb()
  const { data, error } = await db
    .from('notifications')
    .insert({
      user_id: userId,
      type,
      title,
      content: content ? String(content).slice(0, 200) : null,
      link,
      job_id: jobId,
      conversation_id: conversationId,
      message_id: messageId,
    })
    .select()
    .single()

  if (error) {
    console.error('[notify] insert failed:', error.message)
    return
  }

  try {
    const mapped = mapNotificationRow(data)
    emitToUser(userId, 'notification', mapped)
    if (shouldAutoRefresh(type)) {
      emitRefresh(userId, type)
    }
  } catch (err) {
    console.error('[notify] realtime emit failed:', err?.message || err)
  }
}

export async function notifyMany(userIds, payload) {
  await Promise.all(
    [...new Set(userIds.filter(Boolean))].map((id) => notify(id, payload)),
  )
}

/** Profile ids for staff with is_admin or is_superadmin. */
export async function getStaffAdminUserIds() {
  try {
    const db = getDb()
    const [{ data: admins }, { data: supers }] = await Promise.all([
      db.from('profiles').select('id').eq('is_admin', true),
      db.from('profiles').select('id').eq('is_superadmin', true),
    ])
    return [
      ...new Set(
        [...(admins || []), ...(supers || [])]
          .map((r) => r.id)
          .filter(Boolean),
      ),
    ]
  } catch (err) {
    console.error('[getStaffAdminUserIds]', err?.message || err)
    return []
  }
}

/** Fan out an in-app notification to every staff admin. */
export async function notifyStaffAdmins(payload) {
  const ids = await getStaffAdminUserIds()
  if (!ids.length) return
  await notifyMany(ids, payload)
}
