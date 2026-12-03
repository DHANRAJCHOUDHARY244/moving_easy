import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import ListPagination from '@/components/ListPagination'
import { parseListPage } from '@/lib/list-pagination'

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
      <h1 className="mb-5 text-2xl font-black sm:mb-6 sm:text-xl sm:font-bold">
        My Move Requests
      </h1>
      {!jobs?.length ? (
        <p className="py-20 text-center text-gray-400">No requests yet.</p>
      ) : (
        <>
          <div className="space-y-3">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/dashboard/jobs/${job.id}`}
                className="block rounded-xl border border-gray-200 bg-white px-5 py-4 transition-all hover:border-blue-400 hover:shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="mb-2 inline-block rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-700">
                      {job.type.replace('_', ' ')}
                    </span>
                    <p className="text-sm font-medium text-gray-800">
                      {job.pickup_address} → {job.delivery_address}
                    </p>
                    <p className="mt-1 text-xs capitalize text-gray-400">
                      Status: {job.status}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-gray-400">
                    {job.quotes?.[0]?.count ?? 0} quote(s) →
                  </span>
                </div>
              </Link>
            ))}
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