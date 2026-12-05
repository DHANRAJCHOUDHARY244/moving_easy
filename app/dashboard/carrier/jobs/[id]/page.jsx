import {
  Layers,
  MapPin,
  Package,
  Route,
  Shield,
  Wallet,
} from 'lucide-react'
import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import QuoteForm from './QuoteForm'
import ChatPanel from '@/components/ChatPanel'
import BookingActions from '@/components/BookingActions'
import BookingLocation from '@/components/BookingLocation'
import JobLiveRefresh from './JobLiveRefresh'
import BookingTimeline from '@/components/BookingTimeline'
import ProfileChecklist from '@/components/ProfileChecklist'
import JobBids from './JobBids'
import MyQuotePreview from './MyQuotePreview'
import {
  JobBackBar,
  JobRouteHeader,
  MetaTile,
  Section,
  SidebarCard,
  fmtDay,
} from '@/components/jobs/JobDossier'
import {
  distanceKm,
  formatJobMoveWindow,
  formatMoney,
  jobTitle,
  shortAddress,
} from '@/lib/quotes'
import ServiceAreaBadge from '@/components/maps/ServiceAreaBadge'
import RouteMismatchChip from '@/components/maps/RouteMismatchChip'

export const dynamic = 'force-dynamic'

function UnavailableJobCard({ reason, job, message }) {
  const title =
    reason === 'cancelled'
      ? 'This job was cancelled'
      : reason === 'lost_to_other'
        ? 'Another carrier was selected'
        : 'This job isn’t available'

  const body =
    reason === 'cancelled'
      ? 'This job was cancelled. You can’t access it anymore.'
      : reason === 'lost_to_other'
        ? 'Another carrier was selected for this job. You can’t access it.'
        : message ||
          'This job is no longer available in the marketplace. You can’t access it.'

  const routeHint =
    job?.pickup_address || job?.delivery_address
      ? [job.pickup_address, job.delivery_address].filter(Boolean).join(' → ')
      : null

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="mb-3 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="text-slate-500">{body}</p>
      {routeHint && (
        <p className="mt-3 text-sm text-slate-400">{routeHint}</p>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <a
          href="/dashboard/carrier/quotes"
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          Back to quotes
        </a>
        <a
          href="/dashboard/carrier/jobs"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse jobs
        </a>
      </div>
    </div>
  )
}

function bookingDestination(job, booking) {
  const stop =
    booking?.travel_stage === 'picked_up' ? 'delivery' : 'pickup'
  return {
    stop,
    pickupLat: Number(job?.pickup_lat),
    pickupLng: Number(job?.pickup_lng),
    deliveryLat: Number(job?.delivery_lat),
    deliveryLng: Number(job?.delivery_lng),
  }
}

function BookingCard({ booking, job }) {
  if (booking.status === 'confirmed') {
    return (
      <div className="rounded-2xl border border-teal-400 bg-gradient-to-br from-teal-100 via-teal-50 to-white p-5 shadow-[0_12px_40px_-24px_rgba(13,148,136,0.65)]">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-800">
          Carrier workspace
        </p>
        <p className="mt-1 text-base font-semibold text-teal-950">
          Run this job — update steps &amp; share GPS
        </p>
        <p className="mt-1 mb-4 text-sm text-teal-900/75">
          Advance the checklist, broadcast your location, then mark complete so
          the customer can review.
        </p>
        <BookingTimeline booking={booking} role="carrier" />
        <BookingLocation
          bookingId={booking.id}
          role="carrier"
          destination={bookingDestination(job, booking)}
        />
        <div className="mt-4 border-t border-teal-200 pt-4">
          <p className="mb-2 text-xs font-medium text-teal-900">
            Delivery finished?
          </p>
          <BookingActions bookingId={booking.id} role="carrier" />
        </div>
      </div>
    )
  }
  if (booking.status === 'completed') {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 text-sm text-teal-900">
        <p className="font-semibold">Job completed</p>
        {booking.completed_at && (
          <p className="mt-0.5 text-xs text-teal-700">
            Marked complete on {fmtDay(booking.completed_at)}
          </p>
        )}
      </div>
    )
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
      <p className="font-semibold">
        Booking cancelled
        {booking.cancelled_by === 'customer'
          ? ' by the customer'
          : booking.cancelled_by === 'admin'
            ? ' by Moving Easy support'
            : ' by you'}
        {booking.cancelled_at && ` on ${fmtDay(booking.cancelled_at)}`}
      </p>
      {booking.cancellation_reason && (
        <p className="mt-0.5 text-xs text-slate-500">
          Reason: {booking.cancellation_reason}
        </p>
      )}
    </div>
  )
}

export default async function CarrierJobDetailPage({ params }) {
  const { id } = await params
  const user = await getAuthUser()

  if (!user) {
    return (
      <p className="py-20 text-center text-slate-400">
        Please login to view this page.
      </p>
    )
  }

  let pageData
  try {
    pageData = await serverApiJson(`/api/pages/carrier-job/${id}`)
  } catch (err) {
    if (err.status === 404) {
      return <p className="py-20 text-center text-slate-400">Job not found.</p>
    }
    if (err.status === 403) {
      return (
        <UnavailableJobCard
          reason="closed"
          message={err.message}
        />
      )
    }
    throw err
  }

  const checklist = pageData.checklist
  const applicationStatus =
    pageData.application_status ?? pageData.carrier?.application_status

  if (!pageData.active) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="mb-3 text-2xl font-bold">
          {applicationStatus === 'pending'
            ? 'Application under review'
            : 'Account not active'}
        </h1>
        <p className="text-slate-500">
          {applicationStatus === 'pending'
            ? "Your carrier application is pending approval. You'll be able to quote on jobs once an admin reviews and approves your profile."
            : 'Your carrier account is not currently active. Please contact support if you believe this is an error.'}
        </p>
        {applicationStatus === 'pending' && (
          <div className="mt-8 text-left">
            <ProfileChecklist
              checklist={checklist}
              title="Meanwhile, complete your profile"
              intro="You'll need all of these before you can quote on jobs."
            />
          </div>
        )}
      </div>
    )
  }

  if (pageData.unavailable) {
    return (
      <UnavailableJobCard
        reason={pageData.unavailableReason || 'closed'}
        job={pageData.job}
      />
    )
  }

  const job = pageData.job
  if (!job) {
    return <p className="py-20 text-center text-slate-400">Job not found.</p>
  }

  const walletBalance = pageData.walletBalance ?? 0
  const existingQuote = pageData.existingQuote
  const liveQuote = pageData.liveQuote
  const conversationId = pageData.conversationId ?? null
  const company = pageData.company ?? {}
  const competition = pageData.competition
  const preview = pageData.preview
  const myBooking = pageData.myBooking
  const canQuote = !!pageData.canQuote
  const lostToOther = !!pageData.lostToOther

  const photos = job.job_photos || []
  const items = job.job_items || []
  const km =
    pageData.distanceKm != null ? pageData.distanceKm : distanceKm(job)

  return (
    <div>
      <JobLiveRefresh jobId={job.id || id} />

      <JobBackBar
        href="/dashboard/carrier/jobs"
        label="Available jobs"
        statusKey={job.status}
        right={
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
            {jobTitle(job)}
          </span>
        }
      />

      <JobRouteHeader
        job={job}
        km={
          job.route_distance_m != null
            ? Math.round((Number(job.route_distance_m) / 1000) * 10) / 10
            : km
        }
        accentLabel={liveQuote ? 'Your bid' : null}
        accentValue={liveQuote ? Number(liveQuote.price) : null}
        mapHeight="360px"
      />

      <div className="mb-3 flex flex-wrap gap-2">
        <ServiceAreaBadge
          unknown={!job.has_service_area}
          inside={!!job.in_service_area}
        />
        <RouteMismatchChip
          routeDistanceM={job.route_distance_m}
          haversineKm={job.approx_km ?? km}
        />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetaTile icon={Layers} label="Job type" value={jobTitle(job)} />
        <MetaTile
          icon={Package}
          label="Items"
          value={`${items.length} listed`}
        />
        <MetaTile
          icon={Route}
          label="Drive"
          value={
            job.route_distance_m != null
              ? `${(Number(job.route_distance_m) / 1000).toFixed(1)} km`
              : km != null
                ? `~${km} km`
                : 'Approx. TBD'
          }
        />
        <MetaTile
          icon={MapPin}
          label="Access"
          value={
            job.address_redacted
              ? 'Hidden until quote accepted'
              : [
                  job.pickup_floor && `Pick-up: ${job.pickup_floor}`,
                  job.delivery_floor && `Drop-off: ${job.delivery_floor}`,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Not specified'
          }
        />
      </div>

      {myBooking && (
        <div className="mb-5">
          <BookingCard booking={myBooking} job={job} />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          {liveQuote && competition && (
            <Section
              eyebrow="Competition"
              title="Quotes on this job"
              action={
                <span className="text-xs text-slate-400">
                  {competition.bids.length} bid
                  {competition.bids.length === 1 ? '' : 's'}
                </span>
              }
            >
              <JobBids
                title=""
                hideHeader
                bids={competition.bids}
                defaultOpen
              >
                <MyQuotePreview quote={liveQuote} job={job} {...preview} />
              </JobBids>
            </Section>
          )}

          <Section eyebrow="Load" title="What&apos;s moving">
            {items.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {[
                          item.quantity && `${item.quantity}×`,
                          item.weight_kg && `${item.weight_kg} kg`,
                          item.length_cm &&
                            `${item.length_cm}×${item.width_cm || '—'}×${item.height_cm || '—'} cm`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-600">
                      ×{item.quantity || 1}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No item list provided.</p>
            )}

            {job.description && (
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Customer notes
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {job.description}
                </p>
              </div>
            )}
          </Section>

          {photos.length > 0 && (
            <Section eyebrow="Visuals" title="Job photos">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo) => (
                  <a
                    key={photo.id}
                    href={photo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt="Job"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  </a>
                ))}
              </div>
            </Section>
          )}

          {(job.address_redacted ||
            ['open', 'quoted'].includes(job.status)) && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <Shield size={16} className="mt-0.5 shrink-0 text-amber-700" />
              <p>
                Full street addresses and customer contact stay private until
                your quote is accepted. The map shows the route using city-level
                locations only.
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <SidebarCard
            eyebrow="Your move"
            title={`${shortAddress(job.pickup_address)} → ${shortAddress(job.delivery_address)}`}
            subtitle={formatJobMoveWindow(job)}
          >
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Wallet size={14} />
                Wallet
              </span>
              <span className="font-semibold tabular-nums text-slate-800">
                {formatMoney(walletBalance)}
              </span>
            </div>

            {lostToOther ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                This job has already been booked with another carrier.
              </div>
            ) : canQuote ? (
              <>
                {existingQuote?.status === 'withdrawn' && (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
                    You withdrew your {formatMoney(existingQuote.price)} quote.
                    Submit a new one below if you&apos;d still like this job.
                  </p>
                )}
                {checklist.complete ? (
                  <QuoteForm
                    jobId={job.id}
                    existingQuote={null}
                    walletBalance={walletBalance}
                    feeRate={company.platform_fee_rate}
                    minWallet={company.min_wallet_to_quote}
                    compact
                  />
                ) : (
                  <ProfileChecklist
                    checklist={checklist}
                    title="Complete your profile to quote"
                  />
                )}
              </>
            ) : liveQuote ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-400">Your quote</p>
                  <p className="text-2xl font-bold tracking-tight text-slate-900">
                    {formatMoney(liveQuote.price)}
                  </p>
                  <p className="mt-1 text-xs capitalize text-slate-500">
                    Status: {liveQuote.status}
                  </p>
                </div>
                {liveQuote.message && (
                  <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-600">
                    {liveQuote.message}
                  </p>
                )}
                <p className="text-xs text-slate-400">
                  Expand your bid in the list to amend details.
                </p>
              </div>
            ) : null}
          </SidebarCard>

          {conversationId && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
                  Messages
                </p>
                <p className="text-sm font-semibold text-slate-800">
                  Chat with customer
                </p>
              </div>
              <div className="p-3">
                <ChatPanel
                  conversationId={conversationId}
                  currentUserId={user.id}
                  compact
                  restrictOffPlatformContact={
                    !['booked', 'completed'].includes(job.status)
                  }
                />
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
