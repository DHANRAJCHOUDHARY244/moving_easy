import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import ListPagination from '@/components/ListPagination'
import { parseListPage } from '@/lib/list-pagination'

function statusTone(status) {
  if (status === 'booked') return 'bg-emerald-100 text-emerald-700'
  if (status === 'open' || status === 'quoted') return 'bg-sky-100 text-sky-700'
  if (status === 'completed') return 'bg-slate-100 text-slate-600'
  if (status === 'cancelled') return 'bg-rose-50 text-rose-600'
  return 'bg-gray-100 text-gray-500'
}

function statusLabel(status) {
  if (status === 'quoted') return 'Quotes ready'
  if (status === 'open') return 'Awaiting quotes'
  if (status === 'booked') return 'Booked'
  return status
}

export default async function MyJobsPage({ searchParams }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  const sp = await searchParams
  let { page, pageSize } = parseListPage(sp)

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })

  const data = await serverApiJson(`/api/pages/customer-jobs?${qs}`)
  page = data.page ?? page
  pageSize = data.pageSize ?? pageSize
  const total = data.total ?? 0
  const jobs = data.jobs ?? []

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-6 sm:pt-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
        <h1 className="text-2xl font-black sm:text-xl sm:font-bold">
          My Move Requests
        </h1>
        <Link
          href="/get-prices"
          className="inline-flex rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          New request
        </Link>
      </div>

      {!jobs?.length ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-6 py-16 text-center">
          <p className="text-lg font-semibold text-gray-900">No requests yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
            Submit a move request and carriers will compete with quotes.
          </p>
          <Link
            href="/get-prices"
            className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Get Prices
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {jobs.map((job) => {
              const quoteCount = job.quotes?.[0]?.count ?? job.quotes?.length ?? 0
              return (
                <Link
                  key={job.id}
                  href={`/dashboard/jobs/${job.id}`}
                  className="block rounded-xl border border-gray-200 bg-white px-5 py-4 transition-all hover:border-blue-400 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="mb-2 inline-block rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-700">
                        {String(job.type || '').replace(/_/g, ' ')}
                      </span>
                      <p className="truncate text-sm font-medium text-gray-800">
                        {job.pickup_address} → {job.delivery_address}
                      </p>
                      <p className="mt-2">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusTone(job.status)}`}
                        >
                          {statusLabel(job.status)}
                        </span>
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-gray-500">
                      {quoteCount} quote{quoteCount === 1 ? '' : 's'} →
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
          <ListPagination
            basePath="/dashboard/jobs"
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </>
      )}
    </div>
  )
}
