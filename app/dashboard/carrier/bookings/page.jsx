import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import BookingActions from '@/components/BookingActions'
import { platformFee } from '@/lib/quotes'
import { getCompanySettings } from '@/lib/company-settings'
import ListPagination from '@/components/ListPagination'
import { parseListPage } from '@/lib/list-pagination'

const STATUS_STYLES = {
  confirmed: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-gray-100 text-gray-400',
}

const STATUS_LABELS = {
  confirmed: 'On-going',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export default async function CarrierBookingsPage({ searchParams }) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) redirect('/login')
  const company = await getCompanySettings()
  const feeRate = company.platform_fee_rate
  const feePct = Math.round(feeRate * 10000) / 100

  const sp = await searchParams
  let { page, pageSize } = parseListPage(sp)

  const [
    { count: confirmedCount },
    { count: completedCount },
    { count: cancelledCount },
    { count: totalCount },
  ] = await Promise.all([
    supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('carrier_id', user.id)
      .eq('status', 'confirmed'),
    supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('carrier_id', user.id)
      .eq('status', 'completed'),
    supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('carrier_id', user.id)
      .eq('status', 'cancelled'),
    supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('carrier_id', user.id),
  ])

  const total = totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  if (page > totalPages && total > 0) page = totalPages

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const { data: bookings, error: bookingsError } = await supabase
    .from('bookings')
    .select(
      `
      *,
      jobs (
        id, type, pickup_address, delivery_address,
        move_date_from, move_date_to, description
      ),
      quotes (price, message)
    `,
    )
    .eq('carrier_id', user.id)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (bookingsError) {
    console.error('[CarrierBookingsPage] Supabase error:', bookingsError)
  }

  // Mark all unseen (not just this page)
  await supabase
    .from('bookings')
    .update({ viewed_by_carrier: true })
    .eq('carrier_id', user.id)
    .eq('viewed_by_carrier', false)

  return (
    <div>
      <h1 className="mb-2 text-xl font-bold">My Bookings</h1>
      <p className="mb-8 text-sm text-gray-400">Jobs you have been hired for.</p>

      <div className="mb-6 grid grid-cols-3 gap-2 sm:mb-8 sm:gap-3">
        {[
          {
            label: 'Confirmed',
            count: confirmedCount ?? 0,
            style: 'bg-yellow-50 text-yellow-700',
          },
          {
            label: 'Completed',
            count: completedCount ?? 0,
            style: 'bg-green-50 text-green-700',
          },
          {
            label: 'Cancelled',
            count: cancelledCount ?? 0,
            style: 'bg-gray-50 text-gray-500',
          },
        ].map((s) => (
          <div
            key={s.label}
            className={`rounded-xl p-3 text-center sm:p-4 ${s.style}`}
          >
            <p className="text-xl font-bold sm:text-2xl">{s.count}</p>
            <p className="mt-1 text-[10px] font-medium sm:text-xs">{s.label}</p>
          </div>
        ))}
      </div>

      {bookingsError ? (
        <div className="py-20 text-center">
          <p className="text-sm text-red-500">
            Failed to load bookings. Please refresh the page.
          </p>
        </div>
      ) : !bookings?.length ? (
        <div className="py-20 text-center">
          <p className="mb-4 text-sm text-gray-400">
            No bookings yet. Start bidding on jobs to get hired.
          </p>
          <Link
            href="/dashboard/carrier/jobs"
            className="inline-block rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gray-700"
          >
            Browse available jobs
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {bookings.map((booking) => {
              const price = Number(booking.quotes?.price ?? 0)
              const feeAmount = platformFee(price, feeRate)
              const earnings = price - feeAmount
              const jobType = booking.jobs?.type?.replace(/_/g, ' ')

              return (
                <div
                  key={booking.id}
                  className={`rounded-xl border bg-white p-5 ${
                    booking.status === 'confirmed'
                      ? 'border-green-400'
                      : 'border-gray-200'
                  }`}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="inline-block rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-700">
                        {jobType}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          STATUS_STYLES[booking.status] ??
                          'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {STATUS_LABELS[booking.status] ?? booking.status}
                      </span>
                    </div>
                    <Link
                      href={`/dashboard/carrier/jobs/${booking.jobs?.id}`}
                      className="inline-flex min-h-10 shrink-0 items-center text-xs font-semibold text-teal-700 hover:underline"
                    >
                      View ›
                    </Link>
                  </div>

                  <p className="mb-4 line-clamp-2 text-sm font-medium text-gray-800">
                    {booking.jobs?.pickup_address?.split(',')[0]} →{' '}
                    {booking.jobs?.delivery_address?.split(',')[0]}
                  </p>

                  {booking.status === 'cancelled' && (
                    <p className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                      Cancelled by{' '}
                      {booking.cancelled_by === 'carrier'
                        ? 'you'
                        : booking.cancelled_by === 'admin'
                          ? 'Moving Easy support'
                          : 'the customer'}
                      {booking.cancellation_reason
                        ? ` — ${booking.cancellation_reason}`
                        : ''}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-2 rounded-xl bg-gray-50 p-3 text-left sm:grid-cols-3 sm:gap-3 sm:p-4 sm:text-center">
                    <div className="flex items-center justify-between gap-2 sm:block">
                      <p className="mb-0 text-xs text-gray-400 sm:mb-1">
                        Quote price
                      </p>
                      <p className="text-sm font-bold tabular-nums text-gray-900">
                        ${price.toLocaleString('en-NZ')}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:block">
                      <p className="mb-0 text-xs text-gray-400 sm:mb-1">
                        Fee ({feePct}%)
                      </p>
                      <p className="text-sm font-bold tabular-nums text-red-500">
                        −$
                        {feeAmount.toLocaleString('en-NZ', {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-gray-200/80 pt-2 sm:block sm:border-0 sm:pt-0">
                      <p className="mb-0 text-xs text-gray-400 sm:mb-1">
                        Your earnings
                      </p>
                      <p className="text-sm font-bold tabular-nums text-green-600">
                        $
                        {earnings.toLocaleString('en-NZ', {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                  </div>

                  {booking.status === 'confirmed' && (
                    <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <p className="text-xs text-gray-500">
                        Done the move? Mark it complete.
                      </p>
                      <div className="w-full sm:w-auto [&_button]:min-h-11 [&_button]:w-full sm:[&_button]:w-auto">
                        <BookingActions
                          bookingId={booking.id}
                          role="carrier"
                          size="md"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <ListPagination
            basePath="/dashboard/carrier/bookings"
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </>
      )}
    </div>
  )
}
