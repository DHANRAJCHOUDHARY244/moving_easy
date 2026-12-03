import { getCurrentUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { mapNotificationRow } from '@/lib/notification-styles'
import RealtimeProvider from '@/components/realtime/RealtimeProvider'
import FloatingSupportChat from '@/components/support/FloatingSupportChat'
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
    const data = await serverApiJson('/api/notifications?limit=10')
    // Express already maps rows; normalize for UI camelCase helpers
    initialItems = (data.items ?? []).map(mapNotificationRow)
    initialUnreadCount = data.unreadCount ?? data.unread_count ?? 0
  } catch (err) {
    console.error('[NotificationsShell]', err?.message || err)
  }

  const isAdmin = !!session.is_admin
  const isCarrier = !isAdmin && session.role === 'carrier'
  // Floating support bubble: customers + carriers only (admins use /admin/support)
  const showFloatingSupport =
    !!session.id &&
    !isAdmin &&
    (session.role === 'customer' || session.role === 'carrier')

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
        <FloatingSupportChat
          userId={session.id}
          enabled={showFloatingSupport}
        />
      </NotificationProvider>
    </RealtimeProvider>
  )
}