import { serverApiJson } from '@/lib/server-api'
import Link from 'next/link'
import { Suspense } from 'react'
import MembersFilters from './MembersFilters'
import MembersPagination from './MembersPagination'
import AddMemberButton from './AddMemberButton'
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

export default async function AdminMembersPage({ searchParams }) {
  const sp = await searchParams
  const roleFilter =
    sp?.role === 'customer' || sp?.role === 'carrier' ? sp.role : 'all'
  const q = (sp?.q || '').trim()
  const pageSizeRaw = Number(sp?.pageSize)
  const pageSize = [10, 25, 50, 100].includes(pageSizeRaw) ? pageSizeRaw : 10
  let page = Math.max(1, Number(sp?.page) || 1)

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })
  if (roleFilter !== 'all') qs.set('role', roleFilter)
  if (q) qs.set('q', q)

  const data = await serverApiJson(`/api/pages/admin-members?${qs}`)
  page = data.page ?? page
  const totalAll = data.totalAll ?? 0
  const totalCustomers = data.totalCustomers ?? 0
  const totalCarriers = data.totalCarriers ?? 0
  const total = data.total ?? 0
  const members = data.members ?? []

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="People directory"
        title="Members"
        description="Customers and carriers in one calm place — search, filter by role, and open any profile."
        actions={<AddMemberButton />}
        stats={[
          { label: 'Customers', value: totalCustomers },
          { label: 'Carriers', value: totalCarriers },
          { label: 'Everyone', value: totalAll },
          { label: 'This page', value: members.length },
        ]}
      />

      <AdminOpsPanel
        title="Find people"
        subtitle="Filter by role or search name and phone"
        className="mb-5"
      >
        <Suspense fallback={null}>
          <MembersFilters role={roleFilter} q={q} pageSize={pageSize} />
        </Suspense>
      </AdminOpsPanel>

      {!members.length ? (
        <div className="rounded-2xl border border-dashed border-teal-200 bg-white/80 py-16 text-center text-sm text-slate-500">
          No members found.
        </div>
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {members.map((m) => (
              <Link
                key={m.id}
                href={`/admin/members/${m.id}`}
                className="block rounded-2xl border border-teal-100 bg-white p-4 shadow-sm transition hover:border-teal-300 active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-800">
                      {m.name}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-slate-500">
                      {m.email}
                    </p>
                    {m.phone ? (
                      <p className="mt-0.5 text-sm text-slate-500">{m.phone}</p>
                    ) : null}
                  </div>
                  <span className="mt-0.5 shrink-0 text-lg leading-none text-teal-400">
                    ›
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-teal-800 ring-1 ring-teal-100">
                    {m.role || '—'}
                  </span>
                  {m.is_superadmin ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                      superadmin
                    </span>
                  ) : m.is_admin ? (
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200">
                      admin
                    </span>
                  ) : null}
                  {m.carrier?.application_status ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                        STATUS_STYLES[m.carrier.application_status] ??
                        'bg-slate-100 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {m.carrier.application_status}
                    </span>
                  ) : null}
                  <span className="ml-auto text-[11px] text-slate-400">
                    {m.created_at
                      ? new Date(m.created_at).toLocaleDateString('en-NZ')
                      : ''}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-teal-50 bg-teal-50/60 text-xs uppercase tracking-wide text-teal-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Joined</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-teal-50">
                  {members.map((m) => (
                    <tr key={m.id} className="transition hover:bg-teal-50/40">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">
                          {m.name}
                        </div>
                        {m.carrier?.legal_company_name && (
                          <div className="mt-0.5 max-w-[180px] truncate text-xs text-slate-400">
                            {m.carrier.legal_company_name}
                          </div>
                        )}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-slate-600">
                        {m.email}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {m.phone || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold capitalize text-teal-800 ring-1 ring-teal-100">
                            {m.role || '—'}
                          </span>
                          {m.is_superadmin ? (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                              superadmin
                            </span>
                          ) : m.is_admin ? (
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">
                              admin
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {m.carrier?.application_status ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                              STATUS_STYLES[m.carrier.application_status] ??
                              'bg-slate-100 text-slate-600 ring-slate-200'
                            }`}
                          >
                            {m.carrier.application_status}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {m.created_at
                          ? new Date(m.created_at).toLocaleDateString('en-NZ')
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/members/${m.id}`}
                          className="text-xs font-semibold text-teal-700 hover:text-teal-600"
                        >
                          View →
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

      <MembersPagination
        page={page}
        pageSize={pageSize}
        total={total}
        role={roleFilter}
        q={q}
      />
    </AdminOpsShell>
  )
}
