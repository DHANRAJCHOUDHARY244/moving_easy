import { createServiceClient } from '@/lib/db'
import Link from 'next/link'
import { Suspense } from 'react'
import CarriersFilters from './CarriersFilters'
import CarriersPagination from './CarriersPagination'

const STATUS_STYLES = {
  active: 'bg-green-100 text-green-700',
  pending: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-red-100 text-red-700',
}

function statusRank(status) {
  if (status === 'pending') return 0
  if (status === 'active') return 1
  return 2
}

export default async function AdminCarriersPage({ searchParams }) {
  const sp = await searchParams
  const statusFilter = ['pending', 'active', 'rejected'].includes(sp?.status)
    ? sp.status
    : 'all'
  const q = (sp?.q || '').trim()
  const pageSizeRaw = Number(sp?.pageSize)
  const pageSize = [10, 25, 50, 100].includes(pageSizeRaw) ? pageSizeRaw : 10
  let page = Math.max(1, Number(sp?.page) || 1)

  const supabase = createServiceClient()

  const { count: pendingCount } = await supabase
    .from('carrier_profiles')
    .select('*', { count: 'exact', head: true })
    .eq('application_status', 'pending')

  let query = supabase
    .from('carrier_profiles')
    .select('*', { count: 'exact' })

  if (statusFilter !== 'all') {
    query = query.eq('application_status', statusFilter)
  }

  if (q) {
    const safe = q.replace(/[%_,]/g, '')
    if (safe) {
      query = query.or(
        `public_name.ilike.%${safe}%,legal_company_name.ilike.%${safe}%,phone.ilike.%${safe}%,city.ilike.%${safe}%`,
      )
    }
  }

  // When viewing "all", prefer pending first then newest
  if (statusFilter === 'all') {
    // PostgREST can't easily custom-rank; fetch page after client-like sort on a larger window is messy.
    // Use created_at desc and keep pending section via status filter tabs instead.
    query = query.order('created_at', { ascending: false })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  let { data: carriers, count } = await query.range(from, to)
  let total = count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)

  if (page > totalPages && total > 0) {
    page = totalPages
    const retryFrom = (page - 1) * pageSize
    let rq = supabase.from('carrier_profiles').select('*', { count: 'exact' })
    if (statusFilter !== 'all') rq = rq.eq('application_status', statusFilter)
    if (q) {
      const safe = q.replace(/[%_,]/g, '')
      if (safe) {
        rq = rq.or(
          `public_name.ilike.%${safe}%,legal_company_name.ilike.%${safe}%,phone.ilike.%${safe}%,city.ilike.%${safe}%`,
        )
      }
    }
    const retry = await rq
      .order('created_at', { ascending: false })
      .range(retryFrom, retryFrom + pageSize - 1)
    carriers = retry.data
    total = retry.count ?? total
  }

  let rows = carriers ?? []
  if (statusFilter === 'all') {
    rows = [...rows].sort((a, b) => {
      const byStatus = statusRank(a.application_status) - statusRank(b.application_status)
      if (byStatus !== 0) return byStatus
      return new Date(b.created_at) - new Date(a.created_at)
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
        <h1 className="text-xl font-bold">Carrier Applications</h1>
        {(pendingCount ?? 0) > 0 && (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-800">
            {pendingCount} pending review
          </span>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-4">
        Review applications, approve or reject carriers.
      </p>

      <Suspense fallback={null}>
        <CarriersFilters status={statusFilter} q={q} pageSize={pageSize} />
      </Suspense>

      {!rows.length ? (
        <p className="rounded-2xl border border-dashed border-gray-200 bg-white py-16 text-center text-sm text-gray-400">
          No carriers found.
        </p>
      ) : (
        <>
          {/* Mobile: app-style cards */}
          <div className="md:hidden space-y-2.5">
            {rows.map((c) => {
              const location =
                [c.city, c.region].filter(Boolean).join(', ') || null
              return (
                <Link
                  key={c.id}
                  href={`/admin/carriers/${c.id}`}
                  className="block rounded-2xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-zinc-900 truncate">
                        {c.public_name || '—'}
                      </p>
                      {c.legal_company_name ? (
                        <p className="mt-0.5 text-sm text-zinc-500 truncate">
                          {c.legal_company_name}
                        </p>
                      ) : null}
                      <p className="mt-1 text-sm text-zinc-500">
                        {[c.phone, location].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                    <span className="shrink-0 text-zinc-300 text-lg leading-none mt-0.5">
                      ›
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        STATUS_STYLES[c.application_status] ??
                        'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {c.application_status}
                    </span>
                    <span className="ml-auto text-[11px] text-zinc-400">
                      {c.created_at
                        ? new Date(c.created_at).toLocaleDateString('en-NZ')
                        : ''}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[720px]">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Carrier</th>
                    <th className="px-4 py-3 font-semibold">Company</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Applied</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {c.public_name || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 truncate max-w-[180px]">
                        {c.legal_company_name || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {c.phone || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600 truncate max-w-[160px]">
                        {[c.city, c.region].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            STATUS_STYLES[c.application_status] ??
                            'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {c.application_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {c.created_at
                          ? new Date(c.created_at).toLocaleDateString('en-NZ')
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/carriers/${c.id}`}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <CarriersPagination
        page={page}
        pageSize={pageSize}
        total={total}
        status={statusFilter}
        q={q}
      />
    </div>
  )
}
