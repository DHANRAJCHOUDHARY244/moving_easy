import { Suspense } from 'react'
import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Layers,
  MapPin,
  Package,
  Phone,
  Route,
  User,
} from 'lucide-react'
import ReviewForm from '@/components/ReviewForm'
import QuotesSection from './QuotesSection'
import CancelJobButton from './CancelJobButton'
import BookingActions from '@/components/BookingActions'
import BookingLocation from '@/components/BookingLocation'
import BookingTimeline from '@/components/BookingTimeline'
import ChatPanel from '@/components/ChatPanel'
import JobLiveRefresh from '@/components/jobs/JobLiveRefresh'
import JobSubmittedBanner from '@/components/jobs/JobSubmittedBanner'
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

export const dynamic = 'force-dynamic'

export default async function CustomerJobDetailPage({ params }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')

  const { id } = await params

  let pageData
  try {
    pageData = await serverApiJson(`/api/pages/customer-job/${id}`)
  } catch (err) {
    if (err.status === 404) {
      return <p className="py-20 text-center text-slate-400">Job not found.</p>
    }
    if (err.status === 401) redirect('/login')
    throw err
  }

  const job = pageData.job
  const enrichedQuotes = pageData.quotes ?? []
  const booking = pageData.booking
  const conversationsByCarrier = pageData.conversationsByCarrier ?? {}
  const existingReview = pageData.existingReview
  const carrierContact = pageData.carrierContact
  const cancelledCarrier = pageData.cancelledCarrier

  if (!job) {
    return <p className="py-20 text-center text-slate-400">Job not found.</p>
  }

  const items = job.job_items || []
  const photos = job.job_photos || []
  const km = distanceKm(job)
  const requestId = String(job.id).slice(0, 6).toUpperCase()

  const acceptedQuote = enrichedQuotes.find((q) => q.status === 'accepted')
  const sidebarCarrierId =
    (booking && booking.status !== 'cancelled' && booking.carrier_id) ||
    acceptedQuote?.carrier_id ||
    null
  const sidebarConversationId = sidebarCarrierId
    ? conversationsByCarrier[sidebarCarrierId]
    : null
  const sidebarCarrierName =
    carrierContact?.public_name ||
    acceptedQuote?.carrier?.public_name ||
    acceptedQuote?.carrier_profiles?.public_name ||
    'Carrier'

  const lowestQuote = enrichedQuotes[0]

  return (
    <div className="mx-auto max-w-5xl px-3 pb-10 pt-6 sm:px-4 sm:pt-8">
      <JobLiveRefresh jobId={job.id || id} />

      <JobBackBar
        href="/dashboard"
        label="My deliveries"
        statusKey={job.status}
        right={
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
            {jobTitle(job)}
          </span>
        }
      />

      <Suspense fallback={null}>
        <JobSubmittedBanner quoteCount={enrichedQuotes.length} />
      </Suspense>

      <JobRouteHeader
        job={job}
        km={km}
        accentLabel={lowestQuote ? 'From' : null}
        accentValue={lowestQuote ? Number(lowestQuote.price) : null}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetaTile icon={Layers} label="Job type" value={jobTitle(job)} />
        <MetaTile
          icon={Package}
          label="Items"
          value={`${items.length} listed`}
        />
        <MetaTile
          icon={Route}
          label="Distance"
          value={km != null ? `~${km} km` : 'Approx. TBD'}
        />
        <MetaTile
          icon={MapPin}
          label="Access"
          value={
            [
              job.pickup_floor && `Pick-up: ${job.pickup_floor}`,
              job.delivery_floor && `Drop-off: ${job.delivery_floor}`,
            ]
              .filter(Boolean)
              .join(' · ') || 'Not specified'
          }
        />
      </div>

      {booking?.status === 'cancelled' && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-semibold">
            Your booking with {cancelledCarrier?.public_name ?? 'the mover'} was
            cancelled
            {booking.cancelled_by === 'carrier'
              ? ' by the mover'
              : booking.cancelled_by === 'admin'
                ? ' by Moving Easy support'
                : ''}
            .
          </p>
          {booking.cancellation_reason && (
            <p className="mt-1 text-amber-800">
              Reason: {booking.cancellation_reason}
            </p>
          )}
          {['open', 'quoted'].includes(job.status) && (
            <p className="mt-2 text-amber-800">
              Your request is open again — choose another quote below.
            </p>
          )}
        </div>
      )}

      {booking?.status === 'completed' && carrierContact && (
        <div className="mb-5 rounded-2xl border border-teal-200 bg-teal-50 p-5 text-sm text-teal-900">
          <p className="font-semibold">
            Move completed with {carrierContact.public_name}
          </p>
          {existingReview && (
            <p className="mt-1 text-teal-800">
              You rated this move {existingReview.rating}/10. Thanks!
            </p>
          )}
        </div>
      )}

      {booking?.status === 'confirmed' && (
        <div className="mb-5 space-y-4">
          {carrierContact ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5">
              <p className="mb-3 font-semibold text-emerald-900">
                Booking confirmed — your mover&apos;s details
              </p>
              <div className="space-y-1.5 text-sm text-emerald-800">
                <p className="inline-flex items-center gap-2">
                  <User size={14} />
                  <strong>{carrierContact.public_name}</strong>
                </p>
                <p className="inline-flex items-center gap-2">
                  <Phone size={14} />
                  {carrierContact.phone ?? 'Not provided'}
                </p>
                {carrierContact.city && (
                  <p className="inline-flex items-center gap-2">
                    <MapPin size={14} />
                    {carrierContact.city}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5">
              <p className="font-semibold text-emerald-900">Booking confirmed</p>
              <p className="mt-1 text-sm text-emerald-800">
                Your move is booked. Track progress below.
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
              For you as the customer
            </p>
            <p className="mt-1 text-base font-semibold text-slate-900">
              Follow the move — no actions required here
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Your mover updates progress and shares GPS. You can cancel below
              if plans change; reviews unlock after they mark the job complete.
            </p>
            <BookingTimeline booking={booking} role="customer" />
            <BookingLocation
              bookingId={booking.id}
              role="customer"
              destination={{
                stop:
                  booking.travel_stage === 'picked_up' ? 'delivery' : 'pickup',
                pickupLat: Number(job?.pickup_lat),
                pickupLng: Number(job?.pickup_lng),
                deliveryLat: Number(job?.delivery_lat),
                deliveryLng: Number(job?.delivery_lng),
              }}
            />
            <div className="mt-4 border-t border-sky-100 pt-4">
              <p className="mb-2 text-xs font-medium text-slate-500">
                Need to cancel this booking?
              </p>
              <BookingActions bookingId={booking.id} role="customer" />
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <Section
            eyebrow="Quotes"
            title={`Quotes received (${enrichedQuotes.length})`}
          >
            <QuotesSection
              quotes={enrichedQuotes}
              job={job}
              userId={user.id}
              conversationsByCarrier={conversationsByCarrier}
              sidebarConversationId={sidebarConversationId}
            />
          </Section>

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
                  Your notes
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {job.description}
                </p>
              </div>
            )}

            {(job.item_loading || job.item_unloading) && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {job.item_loading && (
                  <div className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-sm">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Loading
                    </p>
                    <p className="mt-1 text-slate-700">{job.item_loading}</p>
                  </div>
                )}
                {job.item_unloading && (
                  <div className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-sm">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Unloading
                    </p>
                    <p className="mt-1 text-slate-700">{job.item_unloading}</p>
                  </div>
                )}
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

          {booking?.status === 'completed' && !existingReview && (
            <Section eyebrow="Feedback" title="Leave a review">
              <ReviewForm
                bookingId={booking.id}
                carrierName={carrierContact?.public_name}
              />
            </Section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <SidebarCard
            eyebrow="Your request"
            title={`${shortAddress(job.pickup_address)} → ${shortAddress(job.delivery_address)}`}
            subtitle={formatJobMoveWindow(job)}
          >
            <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm">
              <p className="text-xs text-slate-400">Request ID</p>
              <p className="font-semibold tabular-nums text-slate-800">
                #{requestId}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Posted {fmtDay(job.created_at)}
              </p>
            </div>

            {lowestQuote && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Lowest quote</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatMoney(lowestQuote.price)}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <Link
                href="/get-prices"
                className="rounded-xl bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                Create new request
              </Link>
              {['open', 'quoted'].includes(job.status) && (
                <CancelJobButton jobId={job.id} />
              )}
            </div>
          </SidebarCard>

          {sidebarConversationId && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-5 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
                  Messages
                </p>
                <p className="text-sm font-semibold text-slate-800">
                  Chat with {sidebarCarrierName}
                </p>
              </div>
              <div className="p-3">
                <ChatPanel
                  conversationId={sidebarConversationId}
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
