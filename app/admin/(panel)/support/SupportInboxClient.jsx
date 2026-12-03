'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { MessageCircle, Eye } from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api/client'
import { getSocket } from '@/lib/socket-client'
import { useRealtime } from '@/components/realtime/RealtimeProvider'
import SupportChatPanel from '@/components/support/SupportChatPanel'
import SupportContextSidebar from '@/components/support/SupportContextSidebar'
import { AdminOpsPanel } from '../_ui/AdminOpsChrome'

function initials(name) {
  return String(name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
}

function SlaChip({ state }) {
  const map = {
    met: { label: 'Replied', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
    on_track: { label: 'On track', className: 'bg-teal-50 text-teal-800 ring-teal-200' },
    due_soon: { label: 'Due soon', className: 'bg-amber-50 text-amber-900 ring-amber-200' },
    breached: { label: 'Breached', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
    closed: { label: 'Closed', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  }
  const m = map[state] || map.on_track
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${m.className}`}
    >
      {m.label}
    </span>
  )
}

function CountChip({ active, onClick, label, count, tone = 'teal' }) {
  const tones = {
    teal: {
      on: 'bg-teal-600 text-white',
      off: 'text-slate-600 hover:bg-white',
      badgeOn: 'bg-white/25 text-white',
      badgeOff: 'bg-teal-100 text-teal-800',
    },
    sky: {
      on: 'bg-sky-600 text-white',
      off: 'text-slate-600 hover:bg-white',
      badgeOn: 'bg-white/25 text-white',
      badgeOff: 'bg-sky-100 text-sky-800',
    },
    rose: {
      on: 'bg-rose-600 text-white',
      off: 'text-slate-600 hover:bg-white',
      badgeOn: 'bg-white/25 text-white',
      badgeOff: 'bg-rose-100 text-rose-800',
    },
    amber: {
      on: 'bg-amber-500 text-white',
      off: 'text-slate-600 hover:bg-white',
      badgeOn: 'bg-white/25 text-white',
      badgeOff: 'bg-amber-100 text-amber-900',
    },
    emerald: {
      on: 'bg-emerald-600 text-white',
      off: 'text-slate-600 hover:bg-white',
      badgeOn: 'bg-white/25 text-white',
      badgeOff: 'bg-emerald-100 text-emerald-800',
    },
  }
  const t = tones[tone] || tones.teal
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
        active ? t.on : t.off
      }`}
    >
      {label}
      <span
        className={`min-w-[1.15rem] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold tabular-nums ${
          active ? t.badgeOn : t.badgeOff
        }`}
      >
        {count ?? 0}
      </span>
    </button>
  )
}

export default function SupportInboxClient({
  initialThreads = [],
  initialStatus = 'open',
  initialThreadId = null,
  initialFacets = null,
  currentUserId,
}) {
  const { connected } = useRealtime()
  const [status, setStatus] = useState(initialStatus)
  const [assign, setAssign] = useState('all')
  const [sla, setSla] = useState('all')
  const [threads, setThreads] = useState(initialThreads)
  const [facets, setFacets] = useState(
    initialFacets || {
      open: 0,
      closed: 0,
      all: 0,
      unassigned: 0,
      mine: 0,
      unread: 0,
      sla: { breached: 0, due_soon: 0, on_track: 0, met: 0 },
    },
  )
  const [selectedId, setSelectedId] = useState(
    initialThreadId || initialThreads[0]?.id || null,
  )
  const [loadingList, setLoadingList] = useState(false)
  const [canned, setCanned] = useState([])
  const [viewers, setViewers] = useState([])

  const selected = useMemo(
    () => threads.find((t) => t.id === selectedId) || null,
    [threads, selectedId],
  )

  const otherViewers = useMemo(
    () =>
      (viewers || []).filter((v) => String(v.id) !== String(currentUserId)),
    [viewers, currentUserId],
  )

  const refreshList = async () => {
    setLoadingList(true)
    try {
      const qs = new URLSearchParams({
        status,
        pageSize: '50',
        assign,
        sla,
      })
      const data = await apiGet(`/api/admin/support?${qs}`)
      const next = data.threads || []
      setThreads(next)
      if (data.facets) setFacets(data.facets)
      if (selectedId && !next.some((t) => t.id === selectedId)) {
        setSelectedId(next[0]?.id || null)
      }
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    refreshList()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, assign, sla])

  useEffect(() => {
    apiGet('/api/admin/support/canned')
      .then((d) => setCanned(d.replies || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    setViewers([])
  }, [selectedId])

  useEffect(() => {
    const sock = getSocket()
    if (!sock) return
    const onThread = (payload) => {
      const t = payload?.thread
      if (!t?.id) return
      setThreads((prev) => {
        const idx = prev.findIndex((x) => x.id === t.id)
        if (idx === -1) {
          if (t.status !== status) return prev
          return [t, ...prev]
        }
        const copy = [...prev]
        copy[idx] = { ...copy[idx], ...t }
        return copy
      })
    }
    const onMsg = (payload) => {
      if (payload?.thread) onThread({ thread: payload.thread })
    }
    const onViewers = (payload) => {
      if (String(payload?.threadId) !== String(selectedId)) return
      setViewers(payload.viewers || [])
    }
    sock.on('support:thread_updated', onThread)
    sock.on('support:message', onMsg)
    sock.on('support:viewers', onViewers)
    return () => {
      sock.off('support:thread_updated', onThread)
      sock.off('support:message', onMsg)
      sock.off('support:viewers', onViewers)
    }
  }, [connected, status, selectedId])

  async function toggleStatus(next) {
    if (!selectedId) return
    await apiPost(`/api/admin/support/${selectedId}/status`, { status: next })
    await refreshList()
  }

  async function assignToMe() {
    if (!selectedId) return
    await apiPost(`/api/admin/support/${selectedId}/assign`, {
      adminId: currentUserId,
    })
    await refreshList()
  }

  async function unassign() {
    if (!selectedId) return
    await apiPost(`/api/admin/support/${selectedId}/assign`, { adminId: null })
    await refreshList()
  }

  const slaFacets = facets.sla || {}

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            key: 'open',
            label: 'Open',
            count: facets.open,
            onClick: () => {
              setStatus('open')
              setAssign('all')
              setSla('all')
            },
            active: status === 'open' && sla === 'all' && assign === 'all',
          },
          {
            key: 'unassigned',
            label: 'Unassigned',
            count: facets.unassigned,
            onClick: () => {
              setStatus('open')
              setAssign('unassigned')
              setSla('all')
            },
            active: assign === 'unassigned',
          },
          {
            key: 'breached',
            label: 'SLA breached',
            count: slaFacets.breached,
            onClick: () => {
              setStatus('open')
              setSla('breached')
            },
            active: sla === 'breached',
          },
          {
            key: 'unread',
            label: 'Unread msgs',
            count: facets.unread,
            onClick: () => {
              setStatus('open')
              setSla('all')
            },
            active: false,
          },
        ].map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={c.onClick}
            className={`rounded-2xl border bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
              c.active
                ? 'border-teal-300 ring-2 ring-teal-200'
                : 'border-teal-100'
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {c.label}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {c.count ?? 0}
            </p>
          </button>
        ))}
      </div>

    <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.15fr)_minmax(16rem,0.55fr)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
      <AdminOpsPanel
        title="Conversations"
        subtitle={
          loadingList
            ? 'Refreshing…'
            : `${threads.length} shown · ${facets.unread || 0} unread`
        }
        action={
          <div className="flex max-w-full flex-col items-stretch gap-1.5 sm:items-end">
            <div className="flex flex-wrap gap-1 rounded-xl bg-teal-50/70 p-1 ring-1 ring-teal-100">
              <CountChip
                label="Open"
                count={facets.open}
                active={status === 'open'}
                onClick={() => setStatus('open')}
                tone="teal"
              />
              <CountChip
                label="Closed"
                count={facets.closed}
                active={status === 'closed'}
                onClick={() => {
                  setStatus('closed')
                  setSla('all')
                }}
                tone="teal"
              />
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-sky-50/70 p-1 ring-1 ring-sky-100">
              <CountChip
                label="All"
                count={status === 'open' ? facets.open : facets.closed}
                active={assign === 'all'}
                onClick={() => setAssign('all')}
                tone="sky"
              />
              <CountChip
                label="Mine"
                count={facets.mine}
                active={assign === 'mine'}
                onClick={() => {
                  setStatus('open')
                  setAssign('mine')
                }}
                tone="sky"
              />
              <CountChip
                label="Unassigned"
                count={facets.unassigned}
                active={assign === 'unassigned'}
                onClick={() => {
                  setStatus('open')
                  setAssign('unassigned')
                }}
                tone="sky"
              />
            </div>
            {status === 'open' ? (
              <div className="flex flex-wrap gap-1 rounded-xl bg-amber-50/70 p-1 ring-1 ring-amber-100">
                <CountChip
                  label="Any SLA"
                  count={facets.open}
                  active={sla === 'all'}
                  onClick={() => setSla('all')}
                  tone="amber"
                />
                <CountChip
                  label="On track"
                  count={slaFacets.on_track}
                  active={sla === 'on_track'}
                  onClick={() => setSla('on_track')}
                  tone="emerald"
                />
                <CountChip
                  label="Due soon"
                  count={slaFacets.due_soon}
                  active={sla === 'due_soon'}
                  onClick={() => setSla('due_soon')}
                  tone="amber"
                />
                <CountChip
                  label="Breached"
                  count={slaFacets.breached}
                  active={sla === 'breached'}
                  onClick={() => setSla('breached')}
                  tone="rose"
                />
                <CountChip
                  label="Replied"
                  count={slaFacets.met}
                  active={sla === 'met'}
                  onClick={() => setSla('met')}
                  tone="emerald"
                />
              </div>
            ) : null}
          </div>
        }
      >
        <div className="space-y-2 md:hidden">
          {threads.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`w-full rounded-xl border p-3 text-left transition ${
                selectedId === t.id
                  ? 'border-teal-300 bg-teal-50'
                  : 'border-teal-100 bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Avatar user={t.user} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {t.user?.name || 'Member'}
                    </p>
                    <SlaChip state={t.slaState} />
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {t.last_message_preview || 'No messages yet'}
                  </p>
                </div>
                {(t.unread_for_admin || 0) > 0 ? (
                  <span className="rounded-full bg-teal-600 px-1.5 text-[10px] font-bold text-white">
                    {t.unread_for_admin}
                  </span>
                ) : null}
              </div>
            </button>
          ))}
          {!threads.length ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No {status} conversations.
            </p>
          ) : null}
        </div>

        <div className="hidden overflow-hidden rounded-xl ring-1 ring-teal-100 md:block">
          <table className="min-w-full text-sm">
            <thead className="bg-teal-50/80 text-left text-xs uppercase tracking-wide text-teal-800">
              <tr>
                <th className="px-3 py-2 font-semibold">Member</th>
                <th className="px-3 py-2 font-semibold">Preview</th>
                <th className="px-3 py-2 font-semibold">SLA</th>
                <th className="px-3 py-2 font-semibold">Role</th>
                <th className="px-3 py-2 text-right font-semibold">Unread</th>
              </tr>
            </thead>
            <tbody>
              {threads.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`cursor-pointer border-t border-teal-50 transition hover:bg-teal-50/50 ${
                    selectedId === t.id ? 'bg-teal-50/70' : 'bg-white'
                  }`}
                >
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar user={t.user} />
                      <span className="font-medium text-slate-800">
                        {t.user?.name || 'Member'}
                      </span>
                    </div>
                  </td>
                  <td className="max-w-[180px] truncate px-3 py-2.5 text-slate-500">
                    {t.last_message_preview || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <SlaChip state={t.slaState} />
                  </td>
                  <td className="px-3 py-2.5 capitalize text-slate-600">
                    {t.user_role || t.user?.role || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-teal-700">
                    {t.unread_for_admin || 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!threads.length ? (
            <p className="py-10 text-center text-sm text-slate-400">
              No {status} conversations.
            </p>
          ) : null}
        </div>
      </AdminOpsPanel>

      <div>
        {selectedId ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-100 bg-white px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <Avatar user={selected?.user} large />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-slate-800">
                      {selected?.user?.name || 'Member'}
                    </p>
                    <SlaChip state={selected?.slaState} />
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {selected?.user?.email} · {selected?.user_role}
                    {selected?.assigned_admin_id
                      ? String(selected.assigned_admin_id) ===
                        String(currentUserId)
                        ? ' · Assigned to you'
                        : ' · Assigned'
                      : ' · Unassigned'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={assignToMe}
                  className="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-50"
                >
                  Assign to me
                </button>
                <button
                  type="button"
                  onClick={unassign}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Unassign
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleStatus(
                      selected?.status === 'closed' ? 'open' : 'closed',
                    )
                  }
                  className="rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                >
                  {selected?.status === 'closed' ? 'Reopen' : 'Close'}
                </button>
                {selected?.user?.id ? (
                  <Link
                    href={`/admin/members/${selected.user.id}`}
                    className="rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                  >
                    Profile
                  </Link>
                ) : null}
              </div>
            </div>
            {otherViewers.length > 0 ? (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                <Eye size={14} className="mt-0.5 shrink-0 text-amber-700" />
                <p>
                  <span className="font-semibold">Collision risk:</span>{' '}
                  {otherViewers.map((v) => v.name).join(', ')}{' '}
                  {otherViewers.length === 1 ? 'is' : 'are'} also viewing —
                  coordinate before sending duplicate replies.
                </p>
              </div>
            ) : null}
            <SupportChatPanel
              key={selectedId}
              mode="admin"
              threadId={selectedId}
              currentUserId={currentUserId}
              title="Reply as support"
              showLiveStrip={false}
              cannedReplies={canned}
            />
          </div>
        ) : (
          <div className="flex h-[28rem] flex-col items-center justify-center rounded-2xl border border-dashed border-teal-200 bg-white/70 text-slate-400">
            <MessageCircle size={28} className="mb-2 text-teal-300" />
            <p className="text-sm">Select a conversation to reply</p>
          </div>
        )}
      </div>

      <div className="xl:block">
        {selectedId ? (
          <SupportContextSidebar
            threadId={selectedId}
            userRole={selected?.user_role}
          />
        ) : (
          <div className="hidden rounded-2xl border border-dashed border-sky-200 bg-sky-50/40 p-6 text-center text-xs text-slate-400 xl:block">
            Select a thread to see jobs, bookings, and KYC context
          </div>
        )}
      </div>
    </div>
    </div>
  )
}

function Avatar({ user, large = false }) {
  const size = large ? 'h-10 w-10' : 'h-8 w-8'
  if (user?.avatar_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.avatar_url}
        alt=""
        className={`${size} rounded-full object-cover ring-2 ring-teal-100`}
      />
    )
  }
  return (
    <span
      className={`flex ${size} items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white`}
    >
      {initials(user?.name)}
    </span>
  )
}
