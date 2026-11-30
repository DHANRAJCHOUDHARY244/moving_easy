import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Layers,
  MapPin,
  Package,
  Phone,
  Mail,
  User,
  Truck,
  Wallet,
  MessageSquare,
  Star,
  Hash,
  Clock,
  Building2,
} from 'lucide-react'
import { createServiceClient } from '@/lib/db'
import BookingActions from '@/components/BookingActions'
import ShipmentMap from '@/components/shipment/ShipmentMap'
import {
  formatMoney,
  formatCollectionWindow,
  formatJobMoveWindow,
  platformFee,
} from '@/lib/quotes'
import { getCompanySettings } from '@/lib/company-settings'
import PaginatedItems from '@/components/PaginatedItems'

export const dynamic = 'force-dynamic'

const STATUS = {
  open: {
    label: 'Open',
    bar: 'from-sky-600 to-cyan-500',
    chip: 'bg-sky-100 text-sky-800',
  },
  quoted: {
    label: 'Quoted',
    bar: 'from-amber-500 to-orange-500',
    chip: 'bg-amber-100 text-amber-900',
  },
  booked: {
    label: 'Booked',
    bar: 'from-emerald-600 to-teal-500',
    chip: 'bg-emerald-100 text-emerald-900',
  },
  completed: {
    label: 'Completed',
    bar: 'from-zinc-500 to-zinc-400',
    chip: 'bg-zinc-200 text-zinc-700',
  },
  cancelled: {
    label: 'Cancelled',
    bar: 'from-rose-600 to-red-500',
    chip: 'bg-rose-100 text-rose-800',
  },
}

const QUOTE_CHIP = {
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  accepted: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  rejected: 'bg-zinc-100 text-zinc-600 ring-zinc-200',
  withdrawn: 'bg-zinc-100 text-zinc-500 ring-zinc-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
}

function fmtWhen(iso) {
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

function fmtDay(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-NZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function cityOf(address) {
  if (!address) return '—'
  const parts = String(address)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  return parts[parts.length - 2] || parts[0] || address
}

function Section({ eyebrow, title, children, action }) {
  return (
    <section className="rounded-3xl border border-zinc-200/80 bg-white shadow-[0_1px_0_rgba(0,0,0,0.04),0_12px_40px_-24px_rgba(15,23,42,0.35)] overflow-hidden">
      <div className="flex items-end justify-between gap-4 px-5 sm:px-7 pt-6 pb-4 border-b border-zinc-100">
        <div>
          {eyebrow ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-700/80 mb-1">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900">
            {title}
          </h2>
        </div>
        {action}
      </div>
      <div className="px-5 sm:px-7 py-5 sm:py-6">{children}</div>
    </section>
  )
}

function MetaTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-zinc-50/90 border border-zinc-100 px-4 py-3.5">
      <div className="flex items-center gap-2 text-zinc-400 mb-1.5">
        <Icon size={14} strokeWidth={2.25} />
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">
          {label}
        </span>
      </div>
      <p className="text-sm font-medium text-zinc-900 leading-snug break-words">
        {value || '—'}
      </p>
    </div>
  )
}

export default async function AdminJobDetailPage({ params }) {
  const { id } = await params
  const db = createServiceClient()

  const { data: job } = await db
    .from('jobs')
    .select('*, job_items(*), job_photos(*)')
    .eq('id', id)
    .maybeSingle()

  if (!job) notFound()

  const company = await getCompanySettings()
  const feeRate = company.platform_fee_rate
  const feePct = Math.round(feeRate * 10000) / 100

  const [
    { data: customer },
    { data: quotes },
    { data: bookings },
    { data: walletTx },
    { data: conversations },
    { data: reviews },
  ] = await Promise.all([
    db
      .from('profiles')
      .select(
        'id, numericId, email, first_name, last_name, phone, role, created_at, avatar_url, is_admin',
      )
      .eq('id', job.customer_id)
      .maybeSingle(),
    db
      .from('quotes')
      .select('*')
      .eq('job_id', job.id)
      .order('created_at', { ascending: true }),
    db
      .from('bookings')
      .select('*')
      .eq('job_id', job.id)
      .order('created_at', { ascending: false }),
    db
      .from('wallet_transactions')
      .select('*')
      .eq('job_id', job.id)
      .order('created_at', { ascending: false }),
    db
      .from('conversations')
      .select('id, carrier_id, booking_id, created_at')
      .eq('job_id', job.id),
    db
      .from('reviews')
      .select('*')
      .eq('job_id', job.id)
      .order('created_at', { ascending: false }),
  ])

  const carrierIds = [
    ...new Set([
      ...(quotes ?? []).map((q) => q.carrier_id).filter(Boolean),
      ...(bookings ?? []).map((b) => b.carrier_id).filter(Boolean),
    ]),
  ]

  const { data: carrierProfiles } = carrierIds.length
    ? await db
        .from('carrier_profiles')
        .select(
          'id, public_name, phone, city, application_status, wallet_balance, average_rating, total_reviews, legal_company_name',
        )
        .in('id', carrierIds)
    : { data: [] }

  const { data: carrierUsers } = carrierIds.length
    ? await db
        .from('profiles')
        .select('id, email, first_name, last_name, phone, numericId')
        .in('id', carrierIds)
    : { data: [] }

  const carrierById = Object.fromEntries(
    (carrierProfiles ?? []).map((c) => [c.id, c]),
  )
  const carrierUserById = Object.fromEntries(
    (carrierUsers ?? []).map((u) => [u.id, u]),
  )

  const items = job.job_items ?? []
  const photos = job.job_photos ?? []
  const status = STATUS[job.status] || STATUS.open
  const liveBooking = (bookings ?? []).find((b) => b.status === 'confirmed')
  const acceptedQuote = (quotes ?? []).find((q) => q.status === 'accepted')
  const hasCoords =
    job.pickup_lat != null &&
    job.pickup_lng != null &&
    job.delivery_lat != null &&
    job.delivery_lng != null

  const customerName =
    [customer?.first_name, customer?.last_name].filter(Boolean).join(' ') ||
    'Customer'

  const pickupCity = cityOf(job.pickup_address)
  const deliveryCity = cityOf(job.delivery_address)

  return (
    <div className="pb-16 -mx-1 sm:mx-0">
      {/* Status ribbon */}
      <div
        className={`h-1.5 w-full rounded-full bg-gradient-to-r ${status.bar} mb-6`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href="/admin/jobs"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-800 transition-colors"
        >
          <ArrowLeft size={16} />
          All jobs
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${status.chip}`}
          >
            {status.label}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 bg-zinc-100 px-3 py-1 rounded-full">
            <Hash size={12} />
            Job #{job.numericId ?? '—'}
          </span>
        </div>
      </div>

      {/* Hero dossier */}
      <header className="relative overflow-hidden rounded-[1.75rem] bg-[#0c1210] text-white mb-8 shadow-[0_24px_80px_-32px_rgba(12,18,16,0.85)]">
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 80% 60% at 10% 20%, rgba(45,212,191,0.35), transparent 55%), radial-gradient(ellipse 70% 50% at 90% 80%, rgba(251,191,36,0.18), transparent 50%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative px-5 sm:px-8 pt-8 pb-7 sm:pt-10 sm:pb-9">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-teal-200/80 mb-3">
            Admin job dossier · {job.type?.replace(/_/g, ' ') || 'Move'}
          </p>

          <div className="grid lg:grid-cols-[1fr_auto_1fr] gap-4 lg:gap-6 items-center">
            <div>
              <p className="text-xs text-white/45 uppercase tracking-wider mb-2">
                Pickup
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.05] tracking-tight text-white">
                {pickupCity}
              </h1>
              <p className="mt-3 text-sm text-white/55 leading-relaxed max-w-md">
                {job.pickup_address}
              </p>
            </div>

            <div className="hidden lg:flex flex-col items-center gap-2 text-teal-300/90">
              <div className="h-px w-10 bg-gradient-to-r from-transparent via-teal-300/60 to-transparent" />
              <ArrowRight size={22} strokeWidth={1.75} />
              <div className="h-px w-10 bg-gradient-to-r from-transparent via-teal-300/60 to-transparent" />
            </div>
            <div className="lg:hidden flex items-center gap-2 text-teal-300/80 text-sm font-medium py-1">
              <ArrowRight size={16} />
              to delivery
            </div>

            <div className="lg:text-right">
              <p className="text-xs text-white/45 uppercase tracking-wider mb-2">
                Delivery
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.05] tracking-tight text-white">
                {deliveryCity}
              </h2>
              <p className="mt-3 text-sm text-white/55 leading-relaxed max-w-md lg:ml-auto">
                {job.delivery_address}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/50">
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} />
              Posted {fmtWhen(job.created_at)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} />
              Move window: {formatJobMoveWindow(job)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white/35">
              id {job.id}
            </span>
          </div>
        </div>

        {hasCoords ? (
          <div className="relative border-t border-white/10">
            <ShipmentMap
              pickupAddress={job.pickup_address}
              pickupLat={Number(job.pickup_lat)}
              pickupLng={Number(job.pickup_lng)}
              deliveryAddress={job.delivery_address}
              deliveryLat={Number(job.delivery_lat)}
              deliveryLng={Number(job.delivery_lng)}
              showRoute
              interactive
              height="320px"
              className="rounded-none"
            />
          </div>
        ) : null}
      </header>

      {/* Quick facts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        <MetaTile
          icon={Layers}
          label="Job type"
          value={job.type?.replace(/_/g, ' ')}
        />
        <MetaTile
          icon={Package}
          label="Items"
          value={`${items.length} listed`}
        />
        <MetaTile
          icon={Truck}
          label="Quotes"
          value={`${quotes?.length ?? 0} total`}
        />
        <MetaTile
          icon={Building2}
          label="Floors / access"
          value={[
            job.pickup_floor && `Pick-up: ${job.pickup_floor}`,
            job.delivery_floor && `Drop-off: ${job.delivery_floor}`,
          ]
            .filter(Boolean)
            .join(' · ') || 'Not specified'}
        />
      </div>

      <div className="space-y-6">
        {/* Parties */}
        <Section eyebrow="People" title="Customer & movers">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-zinc-50 to-white p-5">
              <div className="flex items-center gap-2 text-zinc-400 mb-3">
                <User size={15} />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                  Customer
                </span>
              </div>
              <p className="text-lg font-semibold text-zinc-900">
                {customerName}
              </p>
              <div className="mt-3 space-y-1.5 text-sm text-zinc-600">
                <p className="inline-flex items-center gap-2">
                  <Mail size={14} className="text-zinc-400" />
                  {customer?.email || '—'}
                </p>
                <p className="inline-flex items-center gap-2">
                  <Phone size={14} className="text-zinc-400" />
                  {customer?.phone || '—'}
                </p>
                <p className="text-xs text-zinc-400 font-mono pt-1">
                  #{customer?.numericId ?? '—'} · {customer?.id || job.customer_id}
                </p>
              </div>
              {customer?.id ? (
                <Link
                  href={`/admin/members/${customer.id}`}
                  className="mt-4 inline-flex text-sm font-medium text-teal-700 hover:text-teal-900"
                >
                  Open member profile →
                </Link>
              ) : null}
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-teal-50/40 to-white p-5">
              <div className="flex items-center gap-2 text-zinc-400 mb-3">
                <Truck size={15} />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                  Assigned carrier
                </span>
              </div>
              {acceptedQuote || liveBooking ? (
                (() => {
                  const cid =
                    liveBooking?.carrier_id || acceptedQuote?.carrier_id
                  const cp = carrierById[cid]
                  const cu = carrierUserById[cid]
                  return (
                    <>
                      <p className="text-lg font-semibold text-zinc-900">
                        {cp?.public_name || 'Carrier'}
                      </p>
                      <p className="text-sm text-zinc-500 mt-0.5">
                        {cp?.legal_company_name ||
                          [cu?.first_name, cu?.last_name]
                            .filter(Boolean)
                            .join(' ') ||
                          '—'}
                      </p>
                      <div className="mt-3 space-y-1.5 text-sm text-zinc-600">
                        <p className="inline-flex items-center gap-2">
                          <Mail size={14} className="text-zinc-400" />
                          {cu?.email || '—'}
                        </p>
                        <p className="inline-flex items-center gap-2">
                          <Phone size={14} className="text-zinc-400" />
                          {cp?.phone || cu?.phone || '—'}
                        </p>
                        <p className="text-xs text-zinc-400">
                          Wallet {formatMoney(cp?.wallet_balance ?? 0)} · Rating{' '}
                          {cp?.average_rating != null
                            ? Number(cp.average_rating).toFixed(1)
                            : '—'}{' '}
                          ({cp?.total_reviews ?? 0})
                        </p>
                      </div>
                      <Link
                        href={`/admin/carriers/${cid}`}
                        className="mt-4 inline-flex text-sm font-medium text-teal-700 hover:text-teal-900"
                      >
                        Open carrier profile →
                      </Link>
                    </>
                  )
                })()
              ) : (
                <p className="text-sm text-zinc-500 leading-relaxed">
                  No carrier assigned yet. Quotes below show every mover who
                  has bid on this job.
                </p>
              )}
            </div>
          </div>
        </Section>

        {/* Move details */}
        <Section eyebrow="Brief" title="Move details">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
            <MetaTile
              icon={Calendar}
              label="Requested window"
              value={formatJobMoveWindow(job)}
            />
            <MetaTile
              icon={Package}
              label="Loading"
              value={job.item_loading || '—'}
            />
            <MetaTile
              icon={Package}
              label="Unloading"
              value={job.item_unloading || '—'}
            />
            <MetaTile
              icon={MapPin}
              label="Pickup floor"
              value={job.pickup_floor || '—'}
            />
            <MetaTile
              icon={MapPin}
              label="Delivery floor"
              value={job.delivery_floor || '—'}
            />
            <MetaTile
              icon={MapPin}
              label="Coordinates"
              value={
                hasCoords
                  ? `${Number(job.pickup_lat).toFixed(4)}, ${Number(job.pickup_lng).toFixed(4)} → ${Number(job.delivery_lat).toFixed(4)}, ${Number(job.delivery_lng).toFixed(4)}`
                  : 'Missing'
              }
            />
          </div>
          {job.description ? (
            <div className="rounded-2xl bg-zinc-50 border border-zinc-100 px-5 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400 mb-2">
                Customer notes
              </p>
              <p className="text-sm text-zinc-700 whitespace-pre-wrap leading-relaxed">
                {job.description}
              </p>
            </div>
          ) : (
            <p className="text-sm text-zinc-400">No description provided.</p>
          )}
        </Section>

        {/* Inventory */}
        <Section
          eyebrow="Cargo"
          title="Items & photos"
          action={
            <span className="text-xs text-zinc-400">
              {items.length} items · {photos.length} photos
            </span>
          }
        >
          {items.length ? (
            <div className="overflow-x-auto rounded-2xl border border-zinc-200 mb-6">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50 text-left text-[11px] uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Item</th>
                    <th className="px-4 py-2.5 font-semibold">Qty</th>
                    <th className="px-4 py-2.5 font-semibold">Dims (cm)</th>
                    <th className="px-4 py-2.5 font-semibold">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium text-zinc-900">
                        {item.name || 'Untitled'}
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {item.quantity ?? 1}
                      </td>
                      <td className="px-4 py-3 text-zinc-600 tabular-nums">
                        {[item.length_cm, item.width_cm, item.height_cm]
                          .filter((v) => v != null)
                          .join(' × ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {item.weight_kg != null ? `${item.weight_kg} kg` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-zinc-400 mb-6">No items listed.</p>
          )}

          {photos.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {photos.map((photo) => (
                <a
                  key={photo.id}
                  href={photo.url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100"
                >
                  {photo.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.url}
                      alt="Job photo"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                      No URL
                    </div>
                  )}
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-400">No photos uploaded.</p>
          )}
        </Section>

        {/* Quotes */}
        <Section
          eyebrow="Marketplace"
          title="All quotes"
          action={
            acceptedQuote ? (
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Accepted {formatMoney(acceptedQuote.price)}
              </span>
            ) : null
          }
        >
          {!quotes?.length ? (
            <p className="text-sm text-zinc-400">No quotes yet.</p>
          ) : (
            <PaginatedItems items={quotes} resetKey="quotes">
              {(pageQuotes) => (
            <div className="space-y-3">
              {pageQuotes.map((q) => {
                const cp = carrierById[q.carrier_id]
                const cu = carrierUserById[q.carrier_id]
                const fee = platformFee(q.price, feeRate)
                return (
                  <article
                    key={q.id}
                    className="rounded-2xl border border-zinc-200 p-4 sm:p-5 hover:border-teal-200/80 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/carriers/${q.carrier_id}`}
                            className="font-semibold text-zinc-900 hover:text-teal-800"
                          >
                            {cp?.public_name ||
                              cu?.email ||
                              'Unknown carrier'}
                          </Link>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset capitalize ${
                              QUOTE_CHIP[q.status] || QUOTE_CHIP.pending
                            }`}
                          >
                            {q.status}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-1">
                          {cu?.email || '—'} · {fmtWhen(q.created_at)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-semibold tabular-nums tracking-tight text-zinc-900">
                          {formatMoney(q.price)}
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          Platform fee ≈ {formatMoney(fee)} ({feePct}%)
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid sm:grid-cols-2 gap-2 text-sm text-zinc-600">
                      <p>
                        <span className="text-zinc-400">Collection: </span>
                        {formatCollectionWindow(q)}
                      </p>
                      <p>
                        <span className="text-zinc-400">Payment: </span>
                        {(q.payment_methods || []).join(', ') || 'Carrier default'}
                        {(q.payment_timeframes || []).length
                          ? ` · ${(q.payment_timeframes || []).join(', ')}`
                          : ''}
                      </p>
                    </div>
                    {q.message ? (
                      <p className="mt-3 text-sm text-zinc-700 bg-zinc-50 rounded-xl px-3 py-2.5 leading-relaxed">
                        {q.message}
                      </p>
                    ) : null}
                    {q.carrier_notes ? (
                      <p className="mt-2 text-xs text-amber-800/90 bg-amber-50 rounded-xl px-3 py-2">
                        Carrier notes (private): {q.carrier_notes}
                      </p>
                    ) : null}
                    <p className="mt-2 text-[11px] font-mono text-zinc-350 text-zinc-400">
                      quote #{q.numericId ?? '—'} · {q.id}
                    </p>
                  </article>
                )
              })}
            </div>
              )}
            </PaginatedItems>
          )}
        </Section>

        {/* Bookings */}
        <Section
          eyebrow="Lifecycle"
          title="Bookings"
          action={
            liveBooking ? (
              <BookingActions
                bookingId={liveBooking.id}
                role="admin"
                size="sm"
              />
            ) : null
          }
        >
          {!bookings?.length ? (
            <p className="text-sm text-zinc-400">No bookings for this job.</p>
          ) : (
            <PaginatedItems items={bookings} resetKey="bookings">
              {(pageBookings) => (
            <div className="space-y-3">
              {pageBookings.map((b) => {
                const cp = carrierById[b.carrier_id]
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-zinc-200 px-4 py-4 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-zinc-900 capitalize">
                        {b.status}
                        {cp?.public_name ? ` · ${cp.public_name}` : ''}
                      </p>
                      <p className="text-xs text-zinc-500 mt-1 space-x-2">
                        <span>Created {fmtWhen(b.created_at)}</span>
                        {b.completed_at ? (
                          <span>· Completed {fmtWhen(b.completed_at)}</span>
                        ) : null}
                        {b.cancelled_at ? (
                          <span>· Cancelled {fmtWhen(b.cancelled_at)}</span>
                        ) : null}
                      </p>
                      {b.cancellation_reason ? (
                        <p className="text-sm text-rose-700 mt-2">
                          Reason: {b.cancellation_reason}
                        </p>
                      ) : null}
                      <p className="text-[11px] font-mono text-zinc-400 mt-2">
                        booking #{b.numericId ?? '—'} · {b.id}
                      </p>
                    </div>
                    {b.status === 'confirmed' ? (
                      <BookingActions
                        bookingId={b.id}
                        role="admin"
                        size="sm"
                      />
                    ) : null}
                  </div>
                )
              })}
            </div>
              )}
            </PaginatedItems>
          )}
        </Section>

        {/* Money + chat + reviews */}
        <div className="grid lg:grid-cols-3 gap-6">
          <Section eyebrow="Ledger" title="Wallet activity">
            <div className="flex items-center gap-2 text-zinc-400 mb-3 -mt-1">
              <Wallet size={14} />
              <span className="text-xs">Fee rows for this job</span>
            </div>
            {!walletTx?.length ? (
              <p className="text-sm text-zinc-400">No wallet rows.</p>
            ) : (
              <PaginatedItems items={walletTx} resetKey="wallet">
                {(pageTx) => (
                  <ul className="space-y-2">
                    {pageTx.map((tx) => (
                      <li
                        key={tx.id}
                        className="flex items-start justify-between gap-3 text-sm border-b border-zinc-100 pb-2"
                      >
                        <div>
                          <p className="font-medium text-zinc-800 capitalize">
                            {tx.type?.replace(/_/g, ' ')}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {fmtDay(tx.created_at)}
                          </p>
                        </div>
                        <p
                          className={`font-semibold tabular-nums ${
                            tx.type === 'topup'
                              ? 'text-emerald-600'
                              : 'text-rose-600'
                          }`}
                        >
                          {tx.type === 'topup' ? '+' : '-'}
                          {formatMoney(tx.amount)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </PaginatedItems>
            )}
          </Section>

          <Section eyebrow="Inbox" title="Conversations">
            <div className="flex items-center gap-2 text-zinc-400 mb-3 -mt-1">
              <MessageSquare size={14} />
              <span className="text-xs">Threads on this job</span>
            </div>
            {!conversations?.length ? (
              <p className="text-sm text-zinc-400">No chats yet.</p>
            ) : (
              <PaginatedItems items={conversations} resetKey="chats">
                {(pageConvos) => (
                  <ul className="space-y-2">
                    {pageConvos.map((c) => {
                      const cp = carrierById[c.carrier_id]
                      return (
                        <li
                          key={c.id}
                          className="text-sm flex justify-between gap-2 border-b border-zinc-100 pb-2"
                        >
                          <span className="font-medium text-zinc-800">
                            {cp?.public_name || 'Carrier'}
                          </span>
                          <span className="text-xs font-mono text-zinc-400 truncate max-w-[40%]">
                            {c.id}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </PaginatedItems>
            )}
          </Section>

          <Section eyebrow="Feedback" title="Reviews">
            <div className="flex items-center gap-2 text-zinc-400 mb-3 -mt-1">
              <Star size={14} />
              <span className="text-xs">Linked to this job</span>
            </div>
            {!reviews?.length ? (
              <p className="text-sm text-zinc-400">No reviews yet.</p>
            ) : (
              <PaginatedItems items={reviews} resetKey="reviews">
                {(pageReviews) => (
                  <ul className="space-y-3">
                    {pageReviews.map((r) => (
                      <li key={r.id} className="text-sm">
                        <p className="font-semibold text-zinc-900">
                          {r.rating}/10
                        </p>
                        <p className="text-zinc-600 mt-1 leading-relaxed">
                          {r.comment || 'No comment'}
                        </p>
                        <p className="text-xs text-zinc-400 mt-1">
                          {fmtDay(r.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </PaginatedItems>
            )}
          </Section>
        </div>
      </div>
    </div>
  )
}
