import { createServiceClient } from '@/lib/db'
import Link from 'next/link'
import BookingActions from '@/components/BookingActions'
import { ArrowUpRight } from 'lucide-react'
import AdminPagination, { parseAdminPage } from '../AdminPagination'

const STATUS_STYLES = {
  open: 'bg-blue-100 text-blue-700',
  quoted: 'bg-yellow-100 text-yellow-700',
  booked: 'bg-green-100 text-green-700',
  completed: 'bg-gray-100 text-gray-500',
  cancelled: 'bg-red-100 text-red-500',
}

export default async function AdminJobsPage({ searchParams }) {
  const sp = await searchParams
  let { page, pageSize } = parseAdminPage(sp, {
    defaultSize: 10,
    sizes: [10, 25, 50],
  })
  const supabase = createServiceClient()

  const [
    { count: totalAll },
    { count: openCount },
    { count: quotedCount },
    { count: bookedCount },
    { count: completedCount },
  ] = await Promise.all([
    supabase.from('jobs').select('*', { count: 'exact', head: true }),
    supabase
      .from('jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'open'),
    supabase
      .from('jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'quoted'),
    supabase
      .from('jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'booked'),
    supabase
      .from('jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed'),
  ])

  const total = totalAll ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  if (page > totalPages && total > 0) page = totalPages

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data: jobs } = await supabase
    .from('jobs')
    .select('*, quotes(count)')
    .order('created_at', { ascending: false })
    .range(from, to)

  const bookedIds = (jobs ?? [])
    .filter((j) => j.status === 'booked')
    .map((j) => j.id)
  const { data: liveBookings } = bookedIds.length
    ? await supabase
        .from('bookings')
        .select('id, job_id')
        .in('job_id', bookedIds)
        .eq('status', 'confirmed')
    : { data: [] }
  const bookingByJob = Object.fromEntries(
    (liveBookings ?? []).map((b) => [b.job_id, b.id]),
  )

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">All Jobs</h1>
          <p className="mt-1 text-sm text-gray-400">
            Every job on the platform — open a row for the full dossier.
          </p>
        </div>
        <form className="flex items-center gap-2">
          <select
            name="pageSize"
            defaultValue={String(pageSize)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white"
          >
            Apply
          </button>
        </form>
      </div>

      <div className="mb-6 mt-6 grid grid-cols-2 gap-2 sm:mb-8 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
        {[
          { label: 'Total', count: total, style: 'bg-gray-50 text-gray-700' },
          {
            label: 'Open',
            count: openCount ?? 0,
            style: 'bg-blue-50 text-blue-700',
          },
          {
            label: 'Quoted',
            count: quotedCount ?? 0,
            style: 'bg-yellow-50 text-yellow-700',
          },
          {
            label: 'Booked',
            count: bookedCount ?? 0,
            style: 'bg-green-50 text-green-700',
          },
          {
            label: 'Completed',
            count: completedCount ?? 0,
            style: 'bg-gray-50 text-gray-500',
          },
        ].map((s) => (
          <div
            key={s.label}
            className={`rounded-xl p-3 text-center sm:p-4 ${s.style}`}
          >
            <p className="text-xl font-bold sm:text-2xl">{s.count}</p>
            <p className="mt-1 text-xs font-medium">{s.label}</p>
          </div>
        ))}
      </div>

      {!jobs?.length ? (
        <p className="py-20 text-center text-sm text-gray-400">No jobs yet.</p>
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {jobs.map((job) => {
              const pickupCity = job.pickup_address?.split(',')[0]?.trim()
              const deliveryCity = job.delivery_address?.split(',')[0]?.trim()
              const quoteCount = job.quotes?.[0]?.count ?? 0
              return (
                <Link
                  key={job.id}
                  href={`/admin/jobs/${job.id}`}
                  className="block rounded-2xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="mb-0.5 font-mono text-[11px] text-zinc-400">
                        #{job.numericId ?? '—'}
                      </p>
                      <p className="truncate font-semibold text-zinc-900">
                        {pickupCity} → {deliveryCity}
                      </p>
                      <p className="mt-1 text-sm text-zinc-500">
                        {quoteCount} quote{quoteCount === 1 ? '' : 's'} ·{' '}
                        {new Date(job.created_at).toLocaleDateString('en-NZ', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        STATUS_STYLES[job.status] ?? 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="inline-block rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-blue-700">
                      {job.type?.replace(/_/g, ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                      Dossier
                      <ArrowUpRight size={14} />
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>

          <div className="mt-2 space-y-2 md:hidden">
            {jobs
              .filter((j) => bookingByJob[j.id])
              .map((job) => (
                <div
                  key={`ba-${job.id}`}
                  className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2"
                >
                  <span className="truncate text-xs text-zinc-500">
                    #{job.numericId} live booking
                  </span>
                  <BookingActions
                    bookingId={bookingByJob[job.id]}
                    role="admin"
                    size="sm"
                  />
                </div>
              ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      #
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Type
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Route
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Quotes
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Date
                    </th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {jobs.map((job) => {
                    const pickupCity = job.pickup_address?.split(',')[0]?.trim()
                    const deliveryCity =
                      job.delivery_address?.split(',')[0]?.trim()
                    const quoteCount = job.quotes?.[0]?.count ?? 0

                    return (
                      <tr
                        key={job.id}
                        className="group transition-colors hover:bg-gray-50"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs text-gray-400">
                          {job.numericId ?? '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <Link
                            href={`/admin/jobs/${job.id}`}
                            className="inline-block rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-700 hover:bg-blue-100"
                          >
                            {job.type?.replace(/_/g, ' ')}
                          </Link>
                        </td>
                        <td className="max-w-[220px] px-5 py-3.5 text-gray-700">
                          <Link
                            href={`/admin/jobs/${job.id}`}
                            className="block truncate font-medium hover:text-teal-800"
                          >
                            {pickupCity} → {deliveryCity}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 font-medium text-gray-700">
                          {quoteCount}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                              STATUS_STYLES[job.status] ??
                              'bg-gray-100 text-gray-500'
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-gray-400">
                          {new Date(job.created_at).toLocaleDateString('en-NZ', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            {bookingByJob[job.id] ? (
                              <BookingActions
                                bookingId={bookingByJob[job.id]}
                                role="admin"
                                size="sm"
                              />
                            ) : null}
                            <Link
                              href={`/admin/jobs/${job.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 opacity-80 hover:text-teal-900 group-hover:opacity-100"
                            >
                              Open
                              <ArrowUpRight size={14} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <AdminPagination
            basePath="/admin/jobs"
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </>
      )}
    </div>
  )
}
