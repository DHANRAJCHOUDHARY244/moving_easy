'use client'

import { useEffect, useMemo, useState } from 'react'
import { apiGet } from '@/lib/api/client'
import { getSocket } from '@/lib/socket-client'
import { useRealtime } from '@/components/realtime/RealtimeProvider'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'customer', label: 'Customers' },
  { key: 'carrier', label: 'Carriers' },
  { key: 'admin', label: 'Admins' },
]

const POLL_MS = 45_000

function roleLabel(role) {
  if (role === 'superadmin') return 'Admin'
  if (role === 'admin') return 'Admin'
  if (role === 'carrier') return 'Carrier'
  return 'Customer'
}

function matchesFilter(user, filter) {
  if (filter === 'all') return true
  if (filter === 'admin') {
    return user.role === 'admin' || user.role === 'superadmin'
  }
  return user.role === filter
}

export default function LiveOnlineUsers({ title = 'Online users' }) {
  const { connected } = useRealtime()
  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await apiGet('/api/admin/presence/online')
        if (!cancelled) setUsers(data.users || [])
      } catch {
        if (!cancelled) setUsers([])
      }
    }

    load()
    const poll = setInterval(load, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(poll)
    }
  }, [])

  useEffect(() => {
    const sock = getSocket()
    if (!sock) return

    const onUsers = (payload) => {
      setUsers(Array.isArray(payload?.users) ? payload.users : [])
    }
    const subscribe = () => {
      sock.emit('presence:subscribe')
    }

    sock.on('presence:users', onUsers)
    sock.on('connect', subscribe)
    subscribe()

    return () => {
      sock.off('presence:users', onUsers)
      sock.off('connect', subscribe)
    }
  }, [connected])

  const visible = useMemo(
    () => users.filter((u) => matchesFilter(u, filter)),
    [users, filter],
  )

  const counts = useMemo(
    () => ({
      all: users.length,
      customer: users.filter((u) => u.role === 'customer').length,
      carrier: users.filter((u) => u.role === 'carrier').length,
      admin: users.filter(
        (u) => u.role === 'admin' || u.role === 'superadmin',
      ).length,
    }),
    [users],
  )

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              connected && users.length
                ? 'bg-emerald-500'
                : users.length
                  ? 'bg-amber-400'
                  : 'bg-slate-300'
            }`}
          />
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          <span className="text-xs text-slate-500">
            {users.length ? `${users.length} live` : 'Nobody online'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === f.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
              <span className="ml-1 tabular-nums opacity-70">
                {counts[f.key] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {!visible.length ? (
        <p className="py-6 text-center text-sm text-slate-400">
          Nobody online in this filter
        </p>
      ) : (
        <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
          {visible.map((u) => (
            <li
              key={u.id}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                  {(u.name || '?').slice(0, 1).toUpperCase()}
                  <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-white bg-emerald-500" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {u.name}
                  </p>
                  <p className="text-xs text-slate-500">{roleLabel(u.role)}</p>
                </div>
              </div>
              <time className="shrink-0 text-[11px] text-slate-400">
                {u.since
                  ? new Date(u.since).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : ''}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
