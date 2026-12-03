import { serverApiJson } from '@/lib/server-api'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import BookingActions from '@/components/BookingActions'
import { ArrowUpRight } from 'lucide-react'
import AdminPagination, { parseAdminPage } from '../AdminPagination'
import {
  AdminOpsHero,
  AdminOpsPanel,
  AdminOpsPrimaryButton,
  AdminOpsShell,
} from '../_ui/AdminOpsChrome'

// Leaflet breaks SSR on Vercel — load map only in the browser
const JobsClusterMap = dynamic(() => import('@/components/maps/JobsClusterMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[340px] items-center justify-center rounded-xl border border-dashed border-teal-200 bg-teal-50/40 text-sm text-slate-400">
      Loading map…
    </div>
  ),
})

const STATUS_STYLES = {
  open: 'bg-sky-100 text-sky-800 ring-sky-200',
  quoted: 'bg-amber-100 text-amber-900 ring-amber-200',
  booked: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  cancelled: 'bg-rose-100 text-rose-700 ring-rose-200',
}

export default async function AdminJobsPage({ searchParams }) {
  const sp = await searchParams
  let { page, pageSize } = parseAdminPage(sp, {
    defaultSize: 10,
    sizes: [10, 25, 50],
  })

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })
  const statusFilter =
    typeof sp?.status === 'string' && sp.status.trim() ? sp.status.trim() : ''
  if (statusFilter) qs.set('status', statusFilter)

  const data = await serverApiJson(`/api/pages/admin-jobs?${qs}`)
  page = data.page ?? page
  pageSize = data.pageSize ?? pageSize

  const total = data.total ?? 0
  const openCount = data.openCount ?? 0
  const quotedCount = data.quotedCount ?? 0
  const bookedCount = data.bookedCount ?? 0
  const completedCount = data.completedCount ?? 0
  const jobs = data.jobs ?? []
  const bookingByJob = data.bookingByJob ?? {}

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Marketplace moves"
        title="All jobs"
        description="Every job on the platform — open a row for the full dossier, quotes, and live booking controls."
        stats={[
          { label: 'Total', value: total },
          { label: 'Open', value: openCount },
          { label: 'Quoted', value: quotedCount },
          { label: 'Booked', value: bookedCount },
        ]}
      />

      <AdminOpsPanel
        title="Jobs map"
        subtitle="Clustered pickup pins for this page — click a pin to open the job"
        className="mb-5"
      >
        <JobsClusterMap jobs={jobs} height="340px" />
      </AdminOpsPanel>

      <AdminOpsPanel
        title="Rows per page"
        subtitle={`Completed jobs right now: ${completedCount}`}
        className="mb-5"
        action={
          <form className="flex items-center gap-2">
            <select
              name="pageSize"
              defaultValue={String(pageSize)}
              className="rounded-xl border border-teal-100 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-200"
            >
              {[10, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
            <AdminOpsPrimaryButton type="submit" className="!py-2">
              Apply
            </AdminOpsPrimaryButton>
          </form>
        }
      >
        <p className="text-sm text-slate-500">
          Tip: tap any job to open its full dossier.
        </p>
      </AdminOpsPanel>

      {!jobs?.length ? (
        <div className="rounded-2xl border border-dashed border-teal-200 bg-white/80 py-20 text-center text-sm text-slate-500">
          No jobs yet.
        </div>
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
                  href={`/admin/jobs/${String(job.id)}`}
                  className="block rounded-2xl border border-teal-100 bg-white p-4 shadow-sm transition hover:border-teal-300 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="mb-0.5 font-mono text-[11px] text-slate-400">
                        #{job.numericId ?? '—'}
                      </p>
                      <p className="truncate font-semibold text-slate-800">
                        {pickupCity} → {deliveryCity}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {quoteCount} quote{quoteCount === 1 ? '' : 's'} ·{' '}
                        {new Date(job.created_at).toLocaleDateString('en-NZ', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${
                        STATUS_STYLES[job.status] ??
                        'bg-slate-100 text-slate-500 ring-slate-200'
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="inline-block rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-sky-800 ring-1 ring-sky-100">
                      {job.type?.replace(/_/g, ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                      Open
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
                  className="flex items-center justify-between rounded-xl border border-teal-100 bg-teal-50/40 px-3 py-2"
                >
                  <span className="truncate text-xs text-slate-500">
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

          <div className="hidden overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-teal-50 bg-teal-50/60">
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      #
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Type
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Route
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Quotes
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Status
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Date
                    </th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-teal-50">
                  {jobs.map((job) => {
                    const pickupCity = job.pickup_address?.split(',')[0]?.trim()
                    const deliveryCity =
                      job.delivery_address?.split(',')[0]?.trim()
                    const quoteCount = job.quotes?.[0]?.count ?? 0

                    return (
                      <tr
                        key={job.id}
                        className="group transition-colors hover:bg-teal-50/40"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-400">
                          {job.numericId ?? '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <Link
                            href={`/admin/jobs/${String(job.id)}`}
                            className="inline-block rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold capitalize text-sky-800 ring-1 ring-sky-100 hover:bg-sky-100"
                          >
                            {job.type?.replace(/_/g, ' ')}
                          </Link>
                        </td>
                        <td className="max-w-[220px] px-5 py-3.5 text-slate-700">
                          <Link
                            href={`/admin/jobs/${String(job.id)}`}
                            className="block truncate font-medium hover:text-teal-700"
                          >
                            {pickupCity} → {deliveryCity}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 font-medium text-slate-700">
                          {quoteCount}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                              STATUS_STYLES[job.status] ??
                              'bg-slate-100 text-slate-500 ring-slate-200'
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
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
                              href={`/admin/jobs/${String(job.id)}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 opacity-80 hover:text-teal-600 group-hover:opacity-100"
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
    </AdminOpsShell>
  )
}
