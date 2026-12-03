import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import LogoutButton from './LogoutButton'
import ListPagination from '@/components/ListPagination'
import { parseListPage } from '@/lib/list-pagination'
import LiveAdminsStrip from '@/components/support/LiveAdminsStrip'

export default async function CustomerDashboardPage({ searchParams }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')

  const sp = await searchParams
  let { page, pageSize } = parseListPage(sp)

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })

  let data
  try {
    data = await serverApiJson(`/api/pages/customer-dashboard?${qs}`)
  } catch (err) {
    if (err.status === 401) redirect('/login')
    throw err
  }

  const profile = data.profile
  if (profile?.role === 'carrier') redirect('/dashboard/carrier')

  page = data.page ?? page
  pageSize = data.pageSize ?? pageSize
  const total = data.total ?? 0
  const jobs = data.jobs ?? []
  const openJobs = data.openJobs ?? []

  const jobsWithPendingQuotes =
    openJobs.filter((job) =>
      job.quotes?.some((q) => q.status === 'pending'),
    ) ?? []

  const allPendingQuotes = jobsWithPendingQuotes
    .flatMap((j) => j.quotes.filter((q) => q.status === 'pending'))
    .sort((a, b) => a.price - b.price)

  const lowestQuote = allPendingQuotes[0]
  const totalPendingQuotes = allPendingQuotes.length

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-6 sm:pt-10">
      <h1 className="mb-4 text-3xl font-black text-gray-900 sm:mb-8 sm:text-5xl">
        Hi {profile?.first_name}
      </h1>

      <div className="mb-5">
        <LiveAdminsStrip />
      </div>
      <div className="mb-6">
        <Link
          href="/dashboard/support"
          className="inline-flex rounded-full bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-500"
        >
          Chat with support
        </Link>
      </div>

      <nav className="mb-8 hidden gap-6 border-b border-gray-200 md:flex">
        <Link
          href="/get-prices"
          className="pb-3 text-sm text-gray-500 hover:text-gray-900"
        >
          Get Prices
        </Link>
        <Link
          href="/dashboard"
          className="border-b-2 border-gray-900 pb-3 text-sm font-bold text-gray-900"
        >
          My Deliveries ({total})
        </Link>
        <Link
          href="/dashboard/support"
          className="pb-3 text-sm text-gray-500 hover:text-gray-900"
        >
          Support
        </Link>
        <Link
          href="/dashboard/account"
          className="pb-3 text-sm text-gray-500 hover:text-gray-900"
        >
          Account
        </Link>
        <LogoutButton />
      </nav>

      <div className="mb-5 flex items-center justify-between gap-3 md:hidden">
        <p className="text-sm text-zinc-500">
          {total} deliver{total === 1 ? 'y' : 'ies'}
        </p>
        <LogoutButton />
      </div>

      {jobsWithPendingQuotes.length > 0 && (
        <div className="mb-8 rounded-r-xl border-l-4 border-blue-500 bg-blue-50 px-5 py-4">
          <p className="text-base font-bold text-gray-900">
            Confirm quote — you have{' '}
            <strong>
              {totalPendingQuotes} quote{totalPendingQuotes > 1 ? 's' : ''}
            </strong>
            {lowestQuote &&
              `, lowest at $${Number(lowestQuote.price).toLocaleString('en-NZ')}`}
          </p>
        </div>
      )}

      {!jobs?.length ? (
        <div className="py-20 text-center">
          <p className="mb-4 text-gray-400">There are no deliveries here —</p>
          <Link
            href="/get-prices"
            className="font-semibold text-blue-600 hover:underline"
          >
            Get Prices
          </Link>
        </div>
      ) : (
        <>
          <div className="divide-y divide-gray-100">
            {jobs.map((job) => {
              const pendingQuotes =
                job.quotes?.filter((q) => q.status === 'pending') ?? []
              const lowestPrice = [...pendingQuotes].sort(
                (a, b) => a.price - b.price,
              )[0]?.price

              return (
                <Link
                  key={job.id}
                  href={`/dashboard/jobs/${job.id}`}
                  className="flex items-center justify-between rounded-lg px-2 py-5 transition-colors hover:bg-gray-50"
                >
                  <div>
                    <p className="mb-1 font-bold capitalize text-gray-900">
                      {job.type?.replace(/_/g, ' ')}
                    </p>
                    <p className="text-sm text-gray-400">
                      {job.pickup_address?.split(',')[0]} →{' '}
                      {job.delivery_address?.split(',')[0]}
                    </p>
                  </div>
                  <div className="text-right">
                    {pendingQuotes.length > 0 ? (
                      <div>
                        <span className="mb-1 inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                          {pendingQuotes.length} quote
                          {pendingQuotes.length > 1 ? 's' : ''}
                        </span>
                        {lowestPrice && (
                          <p className="text-xs text-gray-400">
                            from $
                            {Number(lowestPrice).toLocaleString('en-NZ')}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          job.status === 'booked'
                            ? 'bg-green-100 text-green-700'
                            : job.status === 'open'
                              ? 'bg-gray-100 text-gray-500'
                              : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {job.status}
                      </span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
          <ListPagination
            basePath="/dashboard"
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </>
      )}
    </div>
  )
}