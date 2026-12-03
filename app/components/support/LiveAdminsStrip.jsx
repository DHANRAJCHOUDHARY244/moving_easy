'use client'

import { useEffect, useState } from 'react'
import { Headphones } from 'lucide-react'
import { apiGet } from '@/lib/api/client'
import { getSocket } from '@/lib/socket-client'
import { useRealtime } from '@/components/realtime/RealtimeProvider'

function initials(name) {
  const parts = String(name || 'A')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
  return parts.map((p) => p[0]?.toUpperCase() || '').join('') || 'A'
}

export default function LiveAdminsStrip({
  title = 'Support team online',
  className = '',
  compact = false,
}) {
  const { connected } = useRealtime()
  const [admins, setAdmins] = useState([])

  useEffect(() => {
    let cancelled = false
    apiGet('/api/support/live-admins')
      .then((data) => {
        if (!cancelled) setAdmins(data.admins || [])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const sock = getSocket()
    if (!sock) return

    const onPresence = (payload) => {
      setAdmins(payload?.admins || [])
    }

    sock.emit('presence:subscribe')
    sock.on('presence:admins', onPresence)
    const onConnect = () => sock.emit('presence:subscribe')
    sock.on('connect', onConnect)

    return () => {
      sock.off('presence:admins', onPresence)
      sock.off('connect', onConnect)
    }
  }, [connected])

  return (
    <div
      className={`rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50/80 to-sky-50/60 ${
        compact ? 'px-3 py-2.5' : 'px-4 py-3'
      } ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm ring-1 ring-teal-100">
          <Headphones size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-800">{title}</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-teal-800 ring-1 ring-teal-100">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  admins.length ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              />
              {admins.length ? `${admins.length} live` : 'Away'}
            </span>
          </div>
          {!admins.length ? (
            <p className="mt-0.5 text-xs text-slate-500">
              No agents online right now — leave a message and we will reply soon.
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {admins.map((a, idx) => (
                <div
                  key={a.id || `${a.name}-${idx}`}
                  className="group relative flex items-center gap-2 rounded-full border border-white bg-white/90 py-1 pl-1 pr-2.5 shadow-sm"
                  title={a.name}
                >
                  {a.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.avatar_url}
                      alt=""
                      className="h-7 w-7 rounded-full object-cover ring-2 ring-emerald-300"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white ring-2 ring-emerald-300">
                      {initials(a.name)}
                    </span>
                  )}
                  {!compact ? (
                    <span className="max-w-[7rem] truncate text-xs font-medium text-slate-700">
                      {a.name}
                    </span>
                  ) : null}
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
