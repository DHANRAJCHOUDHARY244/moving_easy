import Link from 'next/link'
import { ArrowLeft, ArrowRight, Calendar, Clock } from 'lucide-react'
import {
  formatJobMoveWindow,
  formatMoney,
  jobTitle,
} from '@/lib/quotes'
import JobRouteWithNav from '@/components/jobs/JobRouteWithNav'

export const JOB_STATUS = {
  open: {
    label: 'Open for quotes',
    bar: 'from-sky-500 to-cyan-400',
    chip: 'bg-sky-100 text-sky-800',
  },
  quoted: {
    label: 'Quotes in',
    bar: 'from-amber-500 to-orange-400',
    chip: 'bg-amber-100 text-amber-900',
  },
  booked: {
    label: 'Booked',
    bar: 'from-emerald-600 to-teal-500',
    chip: 'bg-emerald-100 text-emerald-900',
  },
  completed: {
    label: 'Completed',
    bar: 'from-slate-400 to-slate-300',
    chip: 'bg-slate-100 text-slate-700',
  },
  cancelled: {
    label: 'Cancelled',
    bar: 'from-rose-500 to-red-400',
    chip: 'bg-rose-100 text-rose-800',
  },
}

export function cityOf(address) {
  if (!address) return '—'
  const parts = String(address)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return parts[parts.length - 2] || parts[0] || address
}

export function fmtWhen(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-NZ', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function fmtDay(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-NZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function Section({ eyebrow, title, children, action }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-end justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          {eyebrow ? (
            <p className="mb-0.5 text-[11px] font-medium uppercase tracking-wider text-teal-700">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
        </div>
        {action}
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  )
}

export function MetaTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="mb-1.5 flex items-center gap-1.5 text-slate-400">
        {Icon ? <Icon size={13} /> : null}
        <span className="text-[11px] font-medium uppercase tracking-wider">
          {label}
        </span>
      </div>
      <p className="text-sm font-semibold capitalize leading-snug text-slate-800">
        {value || '—'}
      </p>
    </div>
  )
}

export function JobBackBar({ href, label, statusKey, right }) {
  const status = JOB_STATUS[statusKey] || JOB_STATUS.open
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Link
        href={href}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
      >
        <ArrowLeft size={15} />
        {label}
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${status.chip}`}
        >
          {status.label}
        </span>
        {right}
      </div>
    </div>
  )
}

export function JobRouteHeader({
  job,
  km,
  accentLabel,
  accentValue,
  mapHeight = '240px',
}) {
  const status = JOB_STATUS[job.status] || JOB_STATUS.open
  const redacted = !!job.address_redacted
  const pickupCity = cityOf(job.pickup_address)
  const deliveryCity = cityOf(job.delivery_address)
  const hasCoords = [
    job.pickup_lat,
    job.pickup_lng,
    job.delivery_lat,
    job.delivery_lng,
  ].every((v) => v != null && Number.isFinite(Number(v)))

  return (
    <header className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className={`h-1 bg-gradient-to-r ${status.bar}`} />
      <div className="bg-gradient-to-br from-teal-50/60 via-white to-slate-50 px-5 py-6 sm:px-7 sm:py-7">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
            Job brief · {jobTitle(job)}
          </p>
          {redacted ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
              City-level until quote accepted
            </span>
          ) : null}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-6">
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-400">
              Host / Pickup
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {pickupCity}
            </h1>
            {!redacted ? (
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                {job.pickup_address}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-400">
                Exact street hidden until your quote is accepted
              </p>
            )}
          </div>

          <div className="hidden flex-col items-center gap-1.5 text-teal-600 lg:flex">
            <ArrowRight size={20} strokeWidth={1.75} />
            {km != null && (
              <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                ~{km} km
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-teal-700 lg:hidden">
            <ArrowRight size={15} />
            to destination
            {km != null && <span className="text-slate-400">· ~{km} km</span>}
          </div>

          <div className="lg:text-right">
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-400">
              Destination
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {deliveryCity}
            </h2>
            {!redacted ? (
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 lg:ml-auto">
                {job.delivery_address}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-400 lg:ml-auto">
                Exact street hidden until your quote is accepted
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={13} />
            Posted {fmtWhen(job.created_at)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} />
            Move window: {formatJobMoveWindow(job)}
          </span>
          {accentLabel && accentValue != null && (
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-700">
              {accentLabel}{' '}
              {typeof accentValue === 'number'
                ? formatMoney(accentValue)
                : accentValue}
            </span>
          )}
        </div>
      </div>

      {hasCoords ? (
        <div className="relative border-t border-slate-200 bg-slate-950/95 p-0">
          {redacted ? (
            <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-full border border-white/20 bg-slate-900/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-100 backdrop-blur-sm">
              Route · city-level pins
            </div>
          ) : null}
          <JobRouteWithNav
            job={job}
            height={mapHeight}
            mapClassName="rounded-none"
          />
        </div>
      ) : (
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
          Map unavailable — coordinates missing for this job
        </div>
      )}
    </header>
  )
}

export function SidebarCard({ eyebrow, title, subtitle, children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {(eyebrow || title) && (
        <div className="border-b border-slate-100 px-5 py-4">
          {eyebrow ? (
            <p className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
              {eyebrow}
            </p>
          ) : null}
          {title ? (
            <p className="mt-1 text-base font-semibold text-slate-900">{title}</p>
          ) : null}
          {subtitle ? (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          ) : null}
        </div>
      )}
      <div className="space-y-4 px-5 py-5">{children}</div>
    </div>
  )
}
