'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react'
import { unlockNotificationSound } from '@/lib/notification-sound'
import {
  useRealtime,
  announceNotification,
} from '@/components/realtime/RealtimeProvider'
import { getSocket } from '@/lib/socket-client'
import NotificationDrawer from './NotificationDrawer'

const NotificationContext = createContext(null)
const EMPTY_ITEMS = Object.freeze([])
export const NOTIF_PAGE_SIZE = 10

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) {
    return {
      items: [],
      unreadCount: 0,
      total: 0,
      drawerOpen: false,
      filter: 'all',
      setFilter: () => {},
      openDrawer: () => {},
      closeDrawer: () => {},
      toggleDrawer: () => {},
      markRead: async () => {},
      markAllRead: async () => {},
      clearOne: async () => {},
      clearRead: async () => {},
      clearAll: async () => {},
      loadMore: async () => {},
      refreshList: async () => {},
      hasMore: false,
      loading: false,
      clearing: false,
      live: false,
    }
  }
  return ctx
}

export default function NotificationProvider({
  children,
  enabled = false,
  initialItems,
  initialUnreadCount = 0,
  isCarrier = false,
  isAdmin = false,
}) {
  const seed = initialItems ?? EMPTY_ITEMS
  const [items, setItems] = useState(seed)
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount)
  const [total, setTotal] = useState(seed.length)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [hasMore, setHasMore] = useState(seed.length >= NOTIF_PAGE_SIZE)
  const [offset, setOffset] = useState(seed.length)
  const [filter, setFilter] = useState('all') // all | unread
  const [, startTransition] = useTransition()
  const seenIdsRef = useRef(new Set(seed.map((n) => n.id)))
  const loadingRef = useRef(false)
  const { connected, onNotification } = useRealtime()

  const seedKey = `${enabled ? 1 : 0}:${initialUnreadCount}:${seed
    .map((n) => n.id)
    .join(',')}`

  useEffect(() => {
    if (!enabled) {
      setItems(EMPTY_ITEMS)
      setUnreadCount(0)
      setTotal(0)
      setOffset(0)
      setHasMore(false)
      seenIdsRef.current = new Set()
      return
    }
    setItems(seed)
    setUnreadCount(initialUnreadCount)
    setTotal(Math.max(seed.length, initialUnreadCount))
    setOffset(seed.length)
    setHasMore(seed.length >= NOTIF_PAGE_SIZE)
    seenIdsRef.current = new Set(seed.map((n) => n.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seedKey captures content
  }, [seedKey])

  useEffect(() => {
    const unlock = () => unlockNotificationSound()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const toggleDrawer = useCallback(() => setDrawerOpen((v) => !v), [])

  const fetchPage = useCallback(
    async ({ reset = false, nextOffset = 0, nextFilter = filter } = {}) => {
      if (!enabled || loadingRef.current) return
      loadingRef.current = true
      setLoading(true)
      try {
        const unreadOnly = nextFilter === 'unread' ? '&unreadOnly=1' : ''
        const res = await fetch(
          `/api/notifications?limit=${NOTIF_PAGE_SIZE}&offset=${nextOffset}${unreadOnly}`,
        )
        if (!res.ok) throw new Error('Failed to load')
        const data = await res.json()
        const next = data.items || []

        startTransition(() => {
          if (reset) {
            seenIdsRef.current = new Set(next.map((n) => n.id))
            setItems(next)
            setOffset(next.length)
          } else {
            setItems((prev) => {
              const merged = [...prev]
              for (const n of next) {
                if (seenIdsRef.current.has(n.id)) continue
                seenIdsRef.current.add(n.id)
                merged.push(n)
              }
              return merged
            })
            setOffset((o) => o + next.length)
          }
          setHasMore(next.length >= NOTIF_PAGE_SIZE)
          if (typeof data.total === 'number') setTotal(data.total)
          if (typeof data.unreadCount === 'number') {
            setUnreadCount(data.unreadCount)
          }
        })
      } catch {
        if (reset) setHasMore(false)
      } finally {
        loadingRef.current = false
        setLoading(false)
      }
    },
    [enabled, filter],
  )

  const refreshList = useCallback(async () => {
    await fetchPage({ reset: true, nextOffset: 0, nextFilter: filter })
  }, [fetchPage, filter])

  const loadMore = useCallback(async () => {
    if (loading || !hasMore || !enabled) return
    await fetchPage({ reset: false, nextOffset: offset, nextFilter: filter })
  }, [enabled, fetchPage, filter, hasMore, loading, offset])

  const changeFilter = useCallback(
    (next) => {
      if (next === filter) return
      setFilter(next)
      setItems(EMPTY_ITEMS)
      setOffset(0)
      setHasMore(true)
      seenIdsRef.current = new Set()
      fetchPage({ reset: true, nextOffset: 0, nextFilter: next })
    },
    [fetchPage, filter],
  )

  const markRead = useCallback(async (notificationIds) => {
    const ids = Array.isArray(notificationIds)
      ? notificationIds
      : [notificationIds]
    if (!ids.length) return

    let marked = 0
    setItems((prev) =>
      prev.map((n) => {
        if (!ids.includes(n.id) || n.isRead) return n
        marked += 1
        return { ...n, isRead: true }
      }),
    )
    if (marked) setUnreadCount((c) => Math.max(0, c - marked))

    try {
      await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: ids }),
      })
    } catch {
      // optimistic
    }
  }, [])

  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
    try {
      await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })
    } catch {
      // ignore
    }
  }, [])

  const removeLocal = useCallback((predicate) => {
    setItems((prev) => {
      const next = []
      let removedUnread = 0
      for (const n of prev) {
        if (predicate(n)) {
          seenIdsRef.current.delete(n.id)
          if (!n.isRead) removedUnread += 1
          continue
        }
        next.push(n)
      }
      if (removedUnread) {
        setUnreadCount((c) => Math.max(0, c - removedUnread))
      }
      setTotal((t) => Math.max(0, t - (prev.length - next.length)))
      return next
    })
  }, [])

  const clearOne = useCallback(
    async (id) => {
      if (!id) return
      removeLocal((n) => n.id === id)
      try {
        await fetch('/api/notifications/clear', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notificationIds: [id] }),
        })
      } catch {
        // optimistic — refresh on next open
      }
    },
    [removeLocal],
  )

  const clearRead = useCallback(async () => {
    setClearing(true)
    removeLocal((n) => n.isRead)
    try {
      await fetch('/api/notifications/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readOnly: true }),
      })
      if (filter === 'all') await refreshList()
    } catch {
      // ignore
    }
    setClearing(false)
  }, [filter, refreshList, removeLocal])

  const clearAll = useCallback(async () => {
    setClearing(true)
    const prevItems = items
    const prevUnread = unreadCount
    const prevTotal = total
    setItems(EMPTY_ITEMS)
    setUnreadCount(0)
    setTotal(0)
    setHasMore(false)
    setOffset(0)
    seenIdsRef.current = new Set()
    try {
      const res = await fetch('/api/notifications/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })
      if (!res.ok) throw new Error('clear failed')
    } catch {
      setItems(prevItems)
      setUnreadCount(prevUnread)
      setTotal(prevTotal)
      setHasMore(prevItems.length >= NOTIF_PAGE_SIZE)
      seenIdsRef.current = new Set(prevItems.map((n) => n.id))
    }
    setClearing(false)
  }, [items, total, unreadCount])

  // Fresh page when drawer opens
  useEffect(() => {
    if (!drawerOpen || !enabled) return
    fetchPage({ reset: true, nextOffset: 0, nextFilter: filter })
  }, [drawerOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  // Live socket notifications
  useEffect(() => {
    if (!enabled) return
    return onNotification((data) => {
      if (!data?.id) return
      if (seenIdsRef.current.has(data.id)) return
      if (filter === 'unread' && data.isRead) return
      seenIdsRef.current.add(data.id)
      setItems((prev) => [data, ...prev])
      setTotal((t) => t + 1)
      if (!data.isRead) {
        setUnreadCount((c) => c + 1)
        announceNotification(data)
      }
    })
  }, [enabled, filter, onNotification])

  // Remote clear from another tab/device
  useEffect(() => {
    if (!enabled || !connected) return
    const sock = getSocket()
    if (!sock) return
    const onCleared = () => {
      refreshList()
    }
    sock.on('notifications:cleared', onCleared)
    return () => sock.off('notifications:cleared', onCleared)
  }, [connected, enabled, refreshList])

  const value = useMemo(
    () => ({
      items,
      unreadCount,
      total,
      drawerOpen,
      filter,
      setFilter: changeFilter,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      markRead,
      markAllRead,
      clearOne,
      clearRead,
      clearAll,
      loadMore,
      refreshList,
      hasMore,
      loading,
      clearing,
      isCarrier,
      isAdmin,
      live: connected,
      pageSize: NOTIF_PAGE_SIZE,
    }),
    [
      items,
      unreadCount,
      total,
      drawerOpen,
      filter,
      changeFilter,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      markRead,
      markAllRead,
      clearOne,
      clearRead,
      clearAll,
      loadMore,
      refreshList,
      hasMore,
      loading,
      clearing,
      isCarrier,
      isAdmin,
      connected,
    ],
  )

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {enabled && <NotificationDrawer />}
    </NotificationContext.Provider>
  )
}
