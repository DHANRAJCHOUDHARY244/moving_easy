import Link from 'next/link'
import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { formatJobMoveWindow } from '@/lib/quotes'
import ProfileChecklist from '@/components/ProfileChecklist'
import ListPagination from '@/components/ListPagination'
import { parseListPage } from '@/lib/list-pagination'
import ServiceAreaBadge from '@/components/maps/ServiceAreaBadge'
import RouteMismatchChip from '@/components/maps/RouteMismatchChip'
import JobsClusterMapClient from '@/components/maps/JobsClusterMapClient'

export default async function CarrierJobsPage({ searchParams }) {
  const user = await getAuthUser()
  if (!user) {
    return (
      <div className="py-24 text-center">
        <p className="text-gray-500">Please sign in to continue.</p>
      </div>
    )
  }

  const sp = await searchParams
  let { page, pageSize } = parseListPage(sp)
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })
  if (typeof sp?.type === 'string' && sp.type) qs.set('type', sp.type)

  const data = await serverApiJson(`/api/pages/carrier-jobs?${qs}`)
  const carrier = data.carrier
  const checklist = data.checklist

  if (!data.active) {
    return (
      <div className="py-10">
        <p className="mb-6 text-center text-gray-500">
          Your account is pending approval. Check back soon.
        </p>
        <ProfileChecklist
          checklist={checklist}
          intro="While we review your application, finish these steps. You'll need all of them before you can quote on jobs."
        />
      </div>
    )
  }

  page = data.page ?? page
  pageSize = data.pageSize ?? pageSize
  const total = data.total ?? 0
  const jobs = data.jobs ?? []

  const categories = Array.isArray(carrier?.service_categories)
    ? carrier.service_categories.filter(Boolean)
    : []

  function getShortAddress(address) {
    if (!address) return ''

    const parts = address
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)

    if (parts.length >= 2) {
      return `${parts[parts.length - 2]}, ${parts[parts.length - 1]}`
    }

    return address
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Available Jobs</h1>

      <ProfileChecklist
        checklist={checklist}
        intro="You can browse jobs now, but you need to finish these steps before you can quote."
      />

      {categories.length === 0 && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You haven&apos;t set service categories yet, so we&apos;re showing all
          open jobs.{' '}
          <Link
            href="/dashboard/carrier/profile"
            className="font-semibold underline hover:no-underline"
          >
            Set categories
          </Link>{' '}
          to focus on the work you want.
        </div>
      )}

      {!jobs || jobs.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-gray-400">No jobs available right now.</p>
        </div>
      ) : (
        <>
          <div className="mb-5 overflow-hidden rounded-xl border border-teal-100">
            <JobsClusterMapClient
              jobs={jobs}
              height="280px"
              linkPrefix="/dashboard/carrier/jobs"
            />
          </div>
          <div className="space-y-4">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/dashboard/carrier/jobs/${job.id}`}
                className="block rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-teal-500 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-1.5">
                      <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-700">
                        {job.type?.replace('_', ' ')}
                      </span>
                      <ServiceAreaBadge
                        unknown={!job.has_service_area}
                        inside={!!job.in_service_area}
                      />
                      <RouteMismatchChip
                        routeDistanceM={job.route_distance_m}
                        haversineKm={job.approx_km}
                      />
                    </div>

                    <p className="font-medium text-gray-800">
                      Pickup: {getShortAddress(job.pickup_address)}
                    </p>

                    <p className="my-1 text-sm text-gray-400">↓</p>

                    <p className="font-medium text-gray-800">
                      Delivery: {getShortAddress(job.delivery_address)}
                    </p>

                    <p className="mt-3 text-sm text-gray-400">
                      {formatJobMoveWindow(job)}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Posted on {new Date(job.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="text-sm font-medium text-teal-600">View →</div>
                </div>
              </Link>
            ))}
          </div>
          <ListPagination
            basePath="/dashboard/carrier/jobs"
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </>
      )}
    </div>
  )
}