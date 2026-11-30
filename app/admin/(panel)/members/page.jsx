import { createServiceClient } from '@/lib/db'
import Link from 'next/link'
import { Suspense } from 'react'
import MembersFilters from './MembersFilters'
import MembersPagination from './MembersPagination'
import AddMemberButton from './AddMemberButton'

const STATUS_STYLES = {
  active: 'bg-green-100 text-green-700',
  pending: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-red-100 text-red-700',
}

function buildProfilesQuery(supabase, { roleFilter, q, countExact = false }) {
  let query = supabase
    .from('profiles')
    .select(
      'id, email, first_name, last_name, phone, role, is_admin, is_superadmin, created_at',
      countExact ? { count: 'exact' } : undefined,
    )
    .order('created_at', { ascending: false })

  if (roleFilter !== 'all') {
    query = query.eq('role', roleFilter)
  }

  if (q) {
    const safe = q.replace(/[%_,]/g, '')
    if (safe) {
      query = query.or(
        `first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,phone.ilike.%${safe}%,email.ilike.%${safe}%`,
      )
    }
  }

  return query
}

export default async function AdminMembersPage({ searchParams }) {
  const sp = await searchParams
  const roleFilter =
    sp?.role === 'customer' || sp?.role === 'carrier' ? sp.role : 'all'
  const q = (sp?.q || '').trim()
  const pageSizeRaw = Number(sp?.pageSize)
  const pageSize = [10, 25, 50, 100].includes(pageSizeRaw) ? pageSizeRaw : 10
  let page = Math.max(1, Number(sp?.page) || 1)

  const supabase = createServiceClient()

  const [{ count: totalAll }, { count: totalCustomers }, { count: totalCarriers }] =
    await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'customer'),
      supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'carrier'),
    ])

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let { data: profiles, count } = await buildProfilesQuery(supabase, {
    roleFilter,
    q,
    countExact: true,
  }).range(from, to)

  const total = count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)

  if (page > totalPages && total > 0) {
    page = totalPages
    const retryFrom = (page - 1) * pageSize
    const retry = await buildProfilesQuery(supabase, {
      roleFilter,
      q,
      countExact: true,
    }).range(retryFrom, retryFrom + pageSize - 1)
    profiles = retry.data
  }

  const rows = profiles ?? []
  const carrierIds = rows.filter((p) => p.role === 'carrier').map((p) => p.id)
  const { data: carriers } =
    carrierIds.length > 0
      ? await supabase
          .from('carrier_profiles')
          .select('id, public_name, application_status, legal_company_name')
          .in('id', carrierIds)
      : { data: [] }

  const carrierById = Object.fromEntries((carriers ?? []).map((c) => [c.id, c]))

  const members = rows.map((p) => {
    const carrier = carrierById[p.id]
    const name =
      [p.first_name, p.last_name].filter(Boolean).join(' ') ||
      carrier?.public_name ||
      '—'
    return {
      ...p,
      name,
      email: p.email || '—',
      carrier,
    }
  })

  return (
    <div>
      <div className="flex items-start sm:items-center justify-between gap-3 mb-2 flex-col sm:flex-row">
        <div>
          <h1 className="text-xl font-bold">Members</h1>
          <p className="text-xs text-gray-400 mt-1">
            {totalCustomers ?? 0} customers · {totalCarriers ?? 0} carriers ·{' '}
            {totalAll ?? 0} total
          </p>
        </div>
        <AddMemberButton />
      </div>
      <p className="text-sm text-gray-500 mb-4 hidden sm:block">
        Browse every customer and carrier in a paginated table.
      </p>

      <Suspense fallback={null}>
        <MembersFilters role={roleFilter} q={q} pageSize={pageSize} />
      </Suspense>

      {!members.length ? (
        <p className="rounded-2xl border border-dashed border-gray-200 bg-white py-16 text-center text-sm text-gray-400">
          No members found.
        </p>
      ) : (
        <>
          {/* Mobile: app-style cards */}
          <div className="md:hidden space-y-2.5">
            {members.map((m) => (
              <Link
                key={m.id}
                href={`/admin/members/${m.id}`}
                className="block rounded-2xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] active:scale-[0.99] transition-transform"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-zinc-900 truncate">{m.name}</p>
                    <p className="mt-0.5 text-sm text-zinc-500 truncate">{m.email}</p>
                    {m.phone ? (
                      <p className="mt-0.5 text-sm text-zinc-500">{m.phone}</p>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-zinc-300 text-lg leading-none mt-0.5">
                    ›
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 capitalize">
                    {m.role || '—'}
                  </span>
                  {m.is_superadmin ? (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      superadmin
                    </span>
                  ) : m.is_admin ? (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                      admin
                    </span>
                  ) : null}
                  {m.carrier?.application_status ? (
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        STATUS_STYLES[m.carrier.application_status] ??
                        'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {m.carrier.application_status}
                    </span>
                  ) : null}
                  <span className="ml-auto text-[11px] text-zinc-400">
                    {m.created_at
                      ? new Date(m.created_at).toLocaleDateString('en-NZ')
                      : ''}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[720px]">
                <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Joined</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {members.map((m) => (
                    <tr key={m.id} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{m.name}</div>
                        {m.carrier?.legal_company_name && (
                          <div className="text-xs text-gray-400 mt-0.5 truncate max-w-[180px]">
                            {m.carrier.legal_company_name}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 truncate max-w-[200px]">
                        {m.email}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {m.phone || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 capitalize">
                            {m.role || '—'}
                          </span>
                          {m.is_superadmin ? (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                              superadmin
                            </span>
                          ) : m.is_admin ? (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                              admin
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {m.carrier?.application_status ? (
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              STATUS_STYLES[m.carrier.application_status] ??
                              'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {m.carrier.application_status}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {m.created_at
                          ? new Date(m.created_at).toLocaleDateString('en-NZ')
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/members/${m.id}`}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          View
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
    </div>
  )
}
