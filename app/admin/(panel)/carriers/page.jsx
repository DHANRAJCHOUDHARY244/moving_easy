import { serverApiJson } from '@/lib/server-api'
import Link from 'next/link'
import { Suspense } from 'react'
import CarriersFilters from './CarriersFilters'
import CarriersPagination from './CarriersPagination'
import {
  AdminOpsHero,
  AdminOpsPanel,
  AdminOpsShell,
} from '../_ui/AdminOpsChrome'

const STATUS_STYLES = {
  active: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  pending: 'bg-amber-100 text-amber-900 ring-amber-200',
  rejected: 'bg-rose-100 text-rose-800 ring-rose-200',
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

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    status: statusFilter,
  })
  if (q) qs.set('q', q)

  const data = await serverApiJson(`/api/pages/admin-carriers?${qs}`)
  page = data.page ?? page
  const pendingCount = data.pendingCount ?? 0
  const total = data.total ?? 0
  const rows = data.rows ?? []

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Partner applications"
        title="Carriers"
        description="Review carrier applications with clear status, contact details, and one-tap review."
        stats={[
          { label: 'Showing', value: total },
          { label: 'Pending review', value: pendingCount },
          { label: 'Page', value: page },
          { label: 'Per page', value: pageSize },
        ]}
      />

      <AdminOpsPanel
        title="Browse carriers"
        subtitle="Filter by status or search name, company, and phone"
        className="mb-5"
      >
        <Suspense fallback={null}>
          <CarriersFilters status={statusFilter} q={q} pageSize={pageSize} />
        </Suspense>
      </AdminOpsPanel>

      {!rows.length ? (
        <div className="rounded-2xl border border-dashed border-teal-200 bg-white/80 py-16 text-center text-sm text-slate-500">
          No carriers match these filters.
        </div>
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {rows.map((c) => {
              const location =
                [c.city, c.region].filter(Boolean).join(', ') || null
              return (
                <Link
                  key={c.id}
                  href={`/admin/carriers/${c.id}`}
                  className="block rounded-2xl border border-teal-100 bg-white p-4 shadow-sm transition hover:border-teal-300 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-800">
                        {c.public_name || '—'}
                      </p>
                      {c.legal_company_name ? (
                        <p className="mt-0.5 truncate text-sm text-slate-500">
                          {c.legal_company_name}
                        </p>
                      ) : null}
                      <p className="mt-1 text-sm text-slate-500">
                        {[c.phone, location].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                    <span className="mt-0.5 shrink-0 text-lg leading-none text-teal-400">
                      ›
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                        STATUS_STYLES[c.application_status] ??
                        'bg-slate-100 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {c.application_status}
                    </span>
                    <span className="ml-auto text-[11px] text-slate-400">
                      {c.created_at
                        ? new Date(c.created_at).toLocaleDateString('en-NZ')
                        : ''}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-teal-50 bg-teal-50/60 text-xs uppercase tracking-wide text-teal-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Carrier</th>
                    <th className="px-4 py-3 font-semibold">Company</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Applied</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-teal-50">
                  {rows.map((c) => (
                    <tr key={c.id} className="transition hover:bg-teal-50/40">
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {c.public_name || '—'}
                      </td>
                      <td className="max-w-[180px] truncate px-4 py-3 text-slate-600">
                        {c.legal_company_name || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.phone || '—'}
                      </td>
                      <td className="max-w-[160px] truncate px-4 py-3 text-slate-600">
                        {[c.city, c.region].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                            STATUS_STYLES[c.application_status] ??
                            'bg-slate-100 text-slate-600 ring-slate-200'
                          }`}
                        >
                          {c.application_status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {c.created_at
                          ? new Date(c.created_at).toLocaleDateString('en-NZ')
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/carriers/${c.id}`}
                          className="text-xs font-semibold text-teal-700 hover:text-teal-600"
                        >
                          Review →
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
    </AdminOpsShell>
  )
}
