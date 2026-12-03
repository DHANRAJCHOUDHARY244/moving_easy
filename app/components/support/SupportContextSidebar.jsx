'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Briefcase,
  Calendar,
  Wallet,
  ShieldCheck,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import { apiGet } from '@/lib/api/client'
import BookingRouteMapCard from '@/components/jobs/BookingRouteMapCard'

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-2 text-xs">
      <span className="text-slate-500">{label}</span>
      <span className="max-w-[60%] truncate text-right font-medium text-slate-800">
        {value ?? '—'}
      </span>
    </div>
  )
}

export default function SupportContextSidebar({ threadId, userRole }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!threadId) {
      setData(null)
      return
    }
    let cancelled = false
    setLoading(true)
    apiGet(`/api/admin/support/${threadId}/context`)
      .then((d) => {
        if (!cancelled) setData(d)
      })
      .catch(() => {
        if (!cancelled) setData(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [threadId])

  if (!threadId) return null

  const checklist = data?.checklist
  const checklistDone =
    checklist && typeof checklist === 'object'
      ? Object.values(checklist).filter((v) => v === true || v?.done === true)
          .length
      : null
  const checklistTotal =
    checklist && typeof checklist === 'object'
      ? Object.keys(checklist).length
      : null

  const mapJob = useMemo(() => {
    const jobs = data?.jobs || []
    return (
      jobs.find(
        (j) =>
          j.pickup_lat != null &&
          j.pickup_lng != null &&
          j.delivery_lat != null &&
          j.delivery_lng != null,
      ) || null
    )
  }, [data?.jobs])

  return (
    <aside className="rounded-2xl border border-sky-100 bg-gradient-to-b from-sky-50/80 to-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">Member context</p>
        {data?.user?.id ? (
          <Link
            href={`/admin/members/${data.user.id}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
          >
            Profile <ExternalLink size={11} />
          </Link>
        ) : null}
      </div>

      {loading ? (
        <p className="flex items-center gap-2 py-6 text-xs text-slate-400">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </p>
      ) : !data ? (
        <p className="py-6 text-center text-xs text-slate-400">
          Context unavailable
        </p>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Row label="Name" value={data.user?.name} />
            <Row label="Email" value={data.user?.email} />
            <Row label="Phone" value={data.user?.phone} />
            <Row
              label="Role"
              value={data.user?.role || userRole || '—'}
            />
          </div>

          {(data.wallet_balance != null || data.application_status) && (
            <div className="space-y-2 rounded-xl bg-white/80 p-3 ring-1 ring-sky-100">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-800">
                <Wallet size={12} /> Carrier
              </p>
              {data.business_name ? (
                <Row label="Business" value={data.business_name} />
              ) : null}
              {data.wallet_balance != null ? (
                <Row
                  label="Wallet"
                  value={`$${Number(data.wallet_balance).toFixed(2)}`}
                />
              ) : null}
              {data.application_status ? (
                <Row label="KYC status" value={data.application_status} />
              ) : null}
              {checklistTotal != null ? (
                <Row
                  label="Checklist"
                  value={`${checklistDone ?? 0}/${checklistTotal}`}
                />
              ) : null}
              {data.user?.id ? (
                <Link
                  href={`/admin/carriers/${data.user.id}`}
                  className="inline-flex items-center gap-1 pt-1 text-[11px] font-semibold text-teal-700 hover:underline"
                >
                  <ShieldCheck size={12} /> Carrier desk
                </Link>
              ) : null}
            </div>
          )}

          {mapJob ? (
            <BookingRouteMapCard job={mapJob} defaultOpen height="180px" />
          ) : null}

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-teal-800">
              <Briefcase size={12} /> Recent jobs
            </p>
            <ul className="space-y-1.5">
              {(data.jobs || []).slice(0, 4).map((j) => (
                <li key={j.id}>
                  <Link
                    href={`/admin/jobs/${j.id}`}
                    className="block rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-teal-50 hover:bg-teal-50/50"
                  >
                    <span className="font-medium capitalize text-slate-800">
                      {j.status || 'job'}
                    </span>
                    <span className="ml-1 text-slate-400">
                      · {j.type || 'move'}
                    </span>
                  </Link>
                </li>
              ))}
              {!data.jobs?.length ? (
                <li className="text-xs text-slate-400">No jobs</li>
              ) : null}
            </ul>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-teal-800">
              <Calendar size={12} /> Recent bookings
            </p>
            <ul className="space-y-1.5">
              {(data.bookings || []).slice(0, 4).map((b) => (
                <li
                  key={b.id}
                  className="rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-teal-50"
                >
                  <span className="font-medium capitalize text-slate-800">
                    {b.status || 'booking'}
                  </span>
                  {b.job_id ? (
                    <Link
                      href={`/admin/jobs/${b.job_id}`}
                      className="ml-1 text-teal-700 hover:underline"
                    >
                      job
                    </Link>
                  ) : null}
                </li>
              ))}
              {!data.bookings?.length ? (
                <li className="text-xs text-slate-400">No bookings</li>
              ) : null}
            </ul>
          </div>
        </div>
      )}
    </aside>
  )
}
