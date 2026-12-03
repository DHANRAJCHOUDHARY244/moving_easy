'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { MessageCircle, X, Headphones } from 'lucide-react'
import { apiGet } from '@/lib/api/client'
import { getSocket } from '@/lib/socket-client'
import { useRealtime } from '@/components/realtime/RealtimeProvider'
import SupportChatPanel from './SupportChatPanel'

/**
 * Floating support chat icon for customers and carriers only.
 */
export default function FloatingSupportChat({
  userId,
  enabled = false,
}) {
  const pathname = usePathname() || ''
  const { connected } = useRealtime()
  const [open, setOpen] = useState(false)
  const [agentsOnline, setAgentsOnline] = useState(0)

  const onSupportPage =
    pathname.startsWith('/dashboard/support') ||
    pathname.startsWith('/dashboard/carrier/support')

  useEffect(() => {
    if (onSupportPage) setOpen(false)
  }, [onSupportPage])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => {
    let cancelled = false
    apiGet('/api/support/live-admins')
      .then((d) => {
        if (!cancelled) setAgentsOnline((d.admins || []).length)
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
      setAgentsOnline((payload?.admins || []).length)
    }
    sock.emit('presence:subscribe')
    sock.on('presence:admins', onPresence)
    sock.on('connect', () => sock.emit('presence:subscribe'))
    return () => {
      sock.off('presence:admins', onPresence)
    }
  }, [connected])

  if (!enabled || !userId || onSupportPage) return null

  return (
    <>
      <div
        className={`fixed z-[70] transition-all duration-300 ease-out ${
          open
            ? 'pointer-events-auto opacity-100 translate-y-0'
            : 'pointer-events-none opacity-0 translate-y-3'
        } bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-3 w-[min(100vw-1.5rem,24rem)] md:bottom-6 md:right-6`}
      >
        <div className="overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-[0_20px_50px_-20px_rgba(13,148,136,0.45)] ring-1 ring-teal-50">
          <div className="flex items-center justify-between gap-2 border-b border-teal-50 bg-gradient-to-r from-teal-50 to-sky-50 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-white shadow-sm">
                <Headphones size={15} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  Support chat
                </p>
                <p className="text-[11px] text-teal-700">
                  {agentsOnline > 0
                    ? `${agentsOnline} agent${agentsOnline === 1 ? '' : 's'} online`
                    : 'Leave a message — we will reply soon'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800"
              aria-label="Close support chat"
            >
              <X size={18} />
            </button>
          </div>
          <div className="max-h-[min(70dvh,520px)] overflow-y-auto p-2.5 [&_.rounded-2xl]:shadow-none">
            {open ? (
              <SupportChatPanel
                currentUserId={userId}
                title="Message our team"
                showLiveStrip={false}
              />
            ) : null}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close support chat' : 'Open support chat'}
        aria-expanded={open}
        className={`fixed z-[70] flex h-14 w-14 items-center justify-center rounded-full shadow-lg shadow-teal-600/30 transition hover:scale-105 active:scale-95 bottom-[calc(4.85rem+env(safe-area-inset-bottom))] right-3 md:bottom-6 md:right-6 ${
          open
            ? 'bg-slate-700 text-white hover:bg-slate-600'
            : 'bg-teal-600 text-white hover:bg-teal-500'
        }`}
      >
        {open ? <X size={22} /> : <MessageCircle size={24} />}
        {!open && agentsOnline > 0 ? (
          <span
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white ring-2 ring-white"
            title={`${agentsOnline} agent${agentsOnline === 1 ? '' : 's'} online`}
          >
            {agentsOnline > 9 ? '9+' : agentsOnline}
          </span>
        ) : null}
      </button>
    </>
  )
}
