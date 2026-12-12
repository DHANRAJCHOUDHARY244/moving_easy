'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { apiPost } from '@/lib/api/client'
import { toast } from 'sonner'
import {
  connectSocket,
  disconnectSocket,
  rebindSocketAuth,
} from '@/lib/socket-client'
import { playNotificationSound } from '@/lib/notification-sound'
import { refreshSession } from '@/lib/auth-client'
import { notificationHref } from '@/lib/notification-styles'

const RealtimeContext = createContext(null)

const REFRESH_DEBOUNCE_MS = 800

export function useRealtime() {
  const ctx = useContext(RealtimeContext)
  if (!ctx) {
    return {
      connected: false,
      lastEventAt: null,
      onNotification: () => () => {},
      scheduleRefresh: null,
    }
  }
  return ctx
}

export default function RealtimeProvider({ enabled = false, children }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [connected, setConnected] = useState(false)
  const [lastEventAt, setLastEventAt] = useState(null)
  const listenersRef = useRef(new Set())
  const refreshTimerRef = useRef(null)
  const lastRefreshRef = useRef(0)

  const scheduleRefresh = useCallback(
    (reason) => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
      refreshTimerRef.current = setTimeout(() => {
        const now = Date.now()
        if (now - lastRefreshRef.current < 500) return
        lastRefreshRef.current = now
        router.refresh()
        if (process.env.NODE_ENV === 'development') {
          console.debug('[realtime] router.refresh', reason)
        }
      }, REFRESH_DEBOUNCE_MS)
    },
    [router],
  )

  const onNotification = useCallback((handler) => {
    listenersRef.current.add(handler)
    return () => listenersRef.current.delete(handler)
  }, [])

  useEffect(() => {
    if (!enabled) {
      disconnectSocket()
      setConnected(false)
      return
    }

    let cancelled = false
    let s = null

    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)
    const onConnectError = async (err) => {
      setConnected(false)
      // Access cookie may have expired — silent refresh then rebind
      if (String(err?.message || '').includes('unauthorized')) {
        try {
          await refreshSession()
          await rebindSocketAuth()
        } catch {
          // stay disconnected until next navigation/login
        }
      }
    }

    const onNotificationEvent = (payload) => {
      setLastEventAt(Date.now())
      queryClient.invalidateQueries({ queryKey: ['pages'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      for (const fn of listenersRef.current) {
        try {
          fn(payload)
        } catch {
          // ignore listener errors
        }
      }
    }

    const onRefresh = (payload) => {
      setLastEventAt(Date.now())
      queryClient.invalidateQueries({ queryKey: ['pages'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      scheduleRefresh(payload?.reason || 'refresh')
    }

    const onForceLogout = async () => {
      try {
        await apiPost('/api/auth/logout', {})
      } catch {
        /* ignore */
      }
      window.location.href = '/login?reason=session'
    }

    ;(async () => {
      s = await connectSocket()
      if (cancelled || !s) return

      s.on('connect', onConnect)
      s.on('disconnect', onDisconnect)
      s.on('connect_error', onConnectError)
      s.on('notification', onNotificationEvent)
      s.on('refresh', onRefresh)
      s.on('session:invalidate', onForceLogout)

      if (s.connected) setConnected(true)
    })()

    // Re-auth after tab focus / silent refresh cycle
    const onVisible = () => {
      void rebindSocketAuth()
    }
    const onVisChange = () => {
      if (document.visibilityState === 'visible') onVisible()
    }
    document.addEventListener('visibilitychange', onVisChange)

    return () => {
      cancelled = true
      if (s) {
        s.off('connect', onConnect)
        s.off('disconnect', onDisconnect)
        s.off('connect_error', onConnectError)
        s.off('notification', onNotificationEvent)
        s.off('refresh', onRefresh)
        s.off('session:invalidate', onForceLogout)
      }
      document.removeEventListener('visibilitychange', onVisChange)
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
      disconnectSocket()
      setConnected(false)
    }
  }, [enabled, scheduleRefresh, queryClient])

  const value = useMemo(
    () => ({
      connected,
      lastEventAt,
      onNotification,
      scheduleRefresh,
    }),
    [connected, lastEventAt, onNotification, scheduleRefresh],
  )

  return (
    <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
  )
}

/** Optional toast helper used by NotificationProvider */
export function announceNotification(data, { isCarrier = false, isAdmin = false } = {}) {
  if (!data?.id) return
  playNotificationSound()
  const href = notificationHref(data, { isCarrier, isAdmin })
  toast(data.title || 'New notification', {
    description: data.content || undefined,
    action: href
      ? {
          label: 'Open',
          onClick: () => {
            window.location.assign(href)
          },
        }
      : undefined,
  })
}
