import Link from 'next/link'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { formatJobMoveWindow } from '@/lib/quotes'
import ProfileChecklist from '@/components/ProfileChecklist'
import { loadChecklist } from '@/lib/carrier-profile'
import ListPagination from '@/components/ListPagination'
import { parseListPage } from '@/lib/list-pagination'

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
  const supabase = await createClient()

  const { data: carrier } = await supabase
    .from('carrier_profiles')
    .select(
      `
      service_categories,
      service_cities,
      application_status
    `,
    )
    .eq('id', user.id)
    .single()

  const checklist = await loadChecklist(user.id)

  if (carrier?.application_status !== 'active') {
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

  const categories = Array.isArray(carrier?.service_categories)
    ? carrier.service_categories.filter(Boolean)
    : []

  function applyFilters(query) {
    let q = query.in('status', ['open', 'quoted'])
    if (categories.length > 0) q = q.in('type', categories)
    return q
  }

  const { count } = await applyFilters(
    supabase.from('jobs').select('*', { count: 'exact', head: true }),
  )

  const total = count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  if (page > totalPages && total > 0) page = totalPages

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data: jobs } = await applyFilters(
    supabase.from('jobs').select('*'),
  )
    .order('created_at', { ascending: false })
    .range(from, to)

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
          <div className="space-y-4">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/dashboard/carrier/jobs/${job.id}`}
                className="block rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-teal-500 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="mb-3 inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-700">
                      {job.type?.replace('_', ' ')}
                    </span>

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
