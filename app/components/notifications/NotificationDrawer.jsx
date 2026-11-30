'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  CheckCheck,
  Loader2,
  Trash2,
  X,
} from 'lucide-react'
import {
  DEFAULT_NOTIFICATION_STYLE,
  NOTIFICATION_STYLE,
  notificationHref,
} from '@/lib/notification-styles'
import { useNotifications } from './NotificationProvider'

function timeAgo(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export default function NotificationDrawer() {
  const {
    items,
    unreadCount,
    total,
    drawerOpen,
    closeDrawer,
    markRead,
    markAllRead,
    clearOne,
    clearRead,
    clearAll,
    loadMore,
    hasMore,
    loading,
    clearing,
    filter,
    setFilter,
    isCarrier,
    isAdmin,
  } = useNotifications()

  const [confirmClear, setConfirmClear] = useState(null) // 'read' | 'all' | null
  const sentinelRef = useRef(null)
  const scrollerRef = useRef(null)

  // Infinite scroll
  useEffect(() => {
    if (!drawerOpen || !hasMore || loading) return
    const node = sentinelRef.current
    if (!node) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore()
      },
      { root: scrollerRef.current, rootMargin: '120px' },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [drawerOpen, hasMore, loading, loadMore, items.length])

  useEffect(() => {
    if (!drawerOpen) setConfirmClear(null)
  }, [drawerOpen])

  const readCount = items.filter((n) => n.isRead).length

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-[70] bg-black/35"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Notifications"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="fixed top-0 right-0 z-[80] flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="border-b border-zinc-200 px-4 py-3.5 pt-[max(0.85rem,env(safe-area-inset-top))]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-zinc-900">
                    Notifications
                  </h2>
                  <p className="text-xs text-zinc-500">
                    {unreadCount > 0
                      ? `${unreadCount} unread`
                      : 'You are all caught up'}
                    {total > 0 ? ` · ${total} total` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-3 flex items-center gap-2">
                {['all', 'unread'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                      filter === key
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                    }`}
                  >
                    {key}
                    {key === 'unread' && unreadCount > 0
                      ? ` (${unreadCount})`
                      : ''}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                  >
                    <CheckCheck size={14} />
                    Mark all read
                  </button>
                )}
                {readCount > 0 && filter !== 'unread' && (
                  <button
                    type="button"
                    disabled={clearing}
                    onClick={() => setConfirmClear('read')}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 disabled:opacity-50"
                  >
                    <Trash2 size={13} />
                    Clear read
                  </button>
                )}
                {items.length > 0 && (
                  <button
                    type="button"
                    disabled={clearing}
                    onClick={() => setConfirmClear('all')}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 size={13} />
                    Clear all
                  </button>
                )}
              </div>

              <AnimatePresence>
                {confirmClear && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5"
                  >
                    <p className="text-xs text-zinc-600">
                      {confirmClear === 'all'
                        ? 'Remove every notification? This cannot be undone.'
                        : 'Remove all read notifications?'}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={clearing}
                        onClick={async () => {
                          if (confirmClear === 'all') await clearAll()
                          else await clearRead()
                          setConfirmClear(null)
                        }}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        {clearing ? 'Clearing…' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(null)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div
              ref={scrollerRef}
              className="flex-1 overflow-y-auto pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-4"
            >
              {loading && !items.length ? (
                <div className="space-y-2 px-4 py-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 animate-pulse rounded-xl bg-zinc-100"
                    />
                  ))}
                </div>
              ) : !items.length ? (
                <div className="flex flex-col items-center justify-center gap-2 px-6 py-20 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                    <Bell size={22} />
                  </span>
                  <p className="text-sm font-medium text-zinc-700">
                    {filter === 'unread'
                      ? 'No unread notifications'
                      : 'No notifications yet'}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Updates about quotes, jobs, and messages will show up here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-100">
                  <AnimatePresence initial={false} mode="popLayout">
                    {items.map((n) => {
                      const style =
                        NOTIFICATION_STYLE[n.type] ?? DEFAULT_NOTIFICATION_STYLE
                      const Icon = style.icon
                      const href = notificationHref(n, { isCarrier, isAdmin })
                      return (
                        <motion.li
                          key={n.id}
                          layout
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 40, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="group relative"
                        >
                          <Link
                            href={href}
                            onClick={() => {
                              if (!n.isRead) markRead([n.id])
                              closeDrawer()
                            }}
                            className={`flex items-start gap-3 px-4 py-3.5 pr-12 transition-colors hover:bg-zinc-50 ${
                              n.isRead ? 'bg-white' : 'bg-teal-50/40'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.bg}`}
                            >
                              <Icon size={16} className={style.fg} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-sm leading-snug ${
                                    n.isRead
                                      ? 'font-medium text-zinc-800'
                                      : 'font-semibold text-zinc-900'
                                  }`}
                                >
                                  {n.title}
                                </p>
                                {!n.isRead && (
                                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-600" />
                                )}
                              </div>
                              {n.content && (
                                <p className="mt-0.5 text-xs text-zinc-500 line-clamp-2">
                                  {n.content}
                                </p>
                              )}
                              <p className="mt-1 text-[11px] text-zinc-400">
                                {timeAgo(n.createdAt)}
                              </p>
                            </div>
                          </Link>
                          <button
                            type="button"
                            aria-label="Clear notification"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              clearOne(n.id)
                            }}
                            className="absolute right-3 top-3 rounded-lg p-1.5 text-zinc-400 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 transition-opacity"
                          >
                            <Trash2 size={14} />
                          </button>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>
              )}

              <div ref={sentinelRef} className="h-4" />

              {loading && items.length > 0 && (
                <div className="flex justify-center py-3 text-zinc-400">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              )}

              {!hasMore && items.length > 0 && (
                <p className="px-4 py-4 text-center text-[11px] text-zinc-400">
                  End of notifications
                </p>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
