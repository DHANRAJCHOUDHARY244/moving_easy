import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/db'
import { mapNotificationRow } from '@/lib/notification-styles'
import RealtimeProvider from '@/components/realtime/RealtimeProvider'
import NotificationProvider from './NotificationProvider'

export default async function NotificationsShell({ children }) {
  const session = await getCurrentUser()

  if (!session) {
    return (
      <RealtimeProvider enabled={false}>
        <NotificationProvider enabled={false}>{children}</NotificationProvider>
      </RealtimeProvider>
    )
  }

  let initialItems = []
  let initialUnreadCount = 0
  try {
    const supabase = await createClient()
    const [{ data: rows }, { count }] = await Promise.all([
      supabase
        .from('notifications')
        .select(
          'id, type, title, content, link, job_id, is_read, created_at',
        )
        .eq('user_id', session.id)
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.id)
        .eq('is_read', false),
    ])
    initialItems = (rows ?? []).map(mapNotificationRow)
    initialUnreadCount = count ?? 0
  } catch (err) {
    console.error('[NotificationsShell]', err?.message || err)
  }

  const isAdmin = !!session.is_admin
  const isCarrier = !isAdmin && session.role === 'carrier'

  return (
    <RealtimeProvider enabled>
      <NotificationProvider
        enabled
        initialItems={initialItems}
        initialUnreadCount={initialUnreadCount}
        isCarrier={isCarrier}
        isAdmin={isAdmin}
      >
        {children}
      </NotificationProvider>
    </RealtimeProvider>
  )
}
