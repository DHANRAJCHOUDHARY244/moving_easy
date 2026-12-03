import Link from 'next/link'
import { Filter, Radar, Search } from 'lucide-react'
import { serverApiJson } from '@/lib/server-api'
import AdminPagination, { parseAdminPage } from '../AdminPagination'
import {
  ActionBadge,
  AdminOpsGhostButton,
  AdminOpsHero,
  AdminOpsPanel,
  AdminOpsPrimaryButton,
  AdminOpsShell,
} from '../_ui/AdminOpsChrome'

export const dynamic = 'force-dynamic'

const ENTITY_OPTIONS = [
  'profiles',
  'jobs',
  'quotes',
  'bookings',
  'wallet_transactions',
  'carrier_profiles',
  'carrier_documents',
  'carrier_insurance',
  'notifications',
  'company_settings',
]

const ACTION_OPTIONS = [
  'create',
  'update',
  'soft_delete',
  'restore',
  'hard_delete',
  'login',
  'logout',
  'status_change',
  'password_reset',
]

export default async function AdminAuditPage({ searchParams }) {
  const sp = await searchParams
  const entity = typeof sp?.entity === 'string' ? sp.entity : ''
  const action = typeof sp?.action === 'string' ? sp.action : ''
  const q = typeof sp?.q === 'string' ? sp.q.trim() : ''
  let { page, pageSize } = parseAdminPage(sp, {
    defaultSize: 10,
    sizes: [10, 25, 50, 100],
  })

  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })
  if (entity) qs.set('entity', entity)
  if (action) qs.set('action', action)
  if (q) qs.set('q', q)

  const result = await serverApiJson(`/api/admin/audit?${qs}`)
  const logs = result.logs ?? []
  const total = result.total ?? 0
  page = result.page ?? page
  pageSize = result.pageSize ?? pageSize
  const totalPages =
    result.totalPages ?? Math.max(1, Math.ceil(total / pageSize) || 1)
  const retentionHours = result.retentionHours ?? 6
  const facets = result.facets || {
    actions: [],
    entities: [],
    last6h: 0,
    last24h: 0,
  }
  const retained = facets.last6h ?? facets.last24h ?? 0

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Activity history"
        title="Audit trail"
        description={`A clear record of important changes — logins, approvals, bookings, and money moves. We automatically keep the last ${retentionHours} hours.`}
        actions={
          <AdminOpsGhostButton as={Link} href="/admin/observability">
            <Radar size={16} />
            Platform health
          </AdminOpsGhostButton>
        }
        stats={[
          { label: 'Matching now', value: total },
          { label: `Kept (${retentionHours}h)`, value: retained },
          {
            label: 'Most common',
            value: facets.actions?.[0]?.action || '—',
          },
          {
            label: 'Pages',
            value: totalPages,
          },
        ]}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(facets.actions || []).slice(0, 4).map((f, i) => (
          <Link
            key={f.action}
            href={`/admin/audit?action=${encodeURIComponent(f.action)}`}
            className={`admin-ops-rise admin-ops-rise-delay-${i + 1} group rounded-2xl border border-teal-100 bg-white/95 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md`}
          >
            <div className="flex items-center justify-between gap-2">
              <ActionBadge action={f.action} />
              <span className="text-xs font-medium text-teal-600 opacity-0 transition group-hover:opacity-100">
                Filter
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight text-slate-800">
              {f.count}
            </p>
          </Link>
        ))}
      </div>

      <AdminOpsPanel
        title="Find an event"
        subtitle="Search by id, actor, or action — then page through every match"
        className="mb-5"
      >
        <form className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <label className="relative min-w-0 flex-1">
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Search
            </span>
            <span className="pointer-events-none absolute bottom-2.5 left-3 text-teal-600/70">
              <Search size={15} />
            </span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Search id, actor, or role…"
              className="w-full rounded-xl border border-teal-100 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-200"
            />
          </label>
          <label>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Area
            </span>
            <select
              name="entity"
              defaultValue={entity}
              className="w-full rounded-xl border border-teal-100 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-200 lg:w-44"
            >
              <option value="">All areas</option>
              {ENTITY_OPTIONS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Action
            </span>
            <select
              name="action"
              defaultValue={action}
              className="w-full rounded-xl border border-teal-100 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-200 lg:w-40"
            >
              <option value="">All actions</option>
              {ACTION_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Per page
            </span>
            <select
              name="pageSize"
              defaultValue={String(pageSize)}
              className="w-full rounded-xl border border-teal-100 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-200 lg:w-28"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <AdminOpsPrimaryButton type="submit">
            <Filter size={15} />
            Apply
          </AdminOpsPrimaryButton>
          {(entity || action || q || pageSize !== 10) && (
            <Link
              href="/admin/audit"
              className="self-center text-sm font-medium text-teal-700 underline-offset-2 hover:underline"
            >
              Clear
            </Link>
          )}
        </form>
      </AdminOpsPanel>

      {!logs.length ? (
        <div className="rounded-2xl border border-dashed border-teal-200 bg-white/80 px-6 py-20 text-center">
          <p className="text-sm font-semibold text-slate-700">
            No matching events
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing filters, or check back after the next change on the
            platform.
          </p>
        </div>
      ) : (
        <>
          <div className="relative space-y-3 before:absolute before:bottom-3 before:left-[1.15rem] before:top-3 before:w-px before:bg-gradient-to-b before:from-teal-400/60 before:via-teal-100 before:to-transparent sm:before:left-[1.35rem]">
            {logs.map((row, idx) => (
              <Link
                key={row.id}
                href={`/admin/audit/${row.id}`}
                className="admin-ops-rise group relative ml-0 block rounded-2xl border border-teal-100/90 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg sm:p-5"
                style={{ animationDelay: `${Math.min(idx, 8) * 0.04}s` }}
              >
                <span className="absolute left-[0.85rem] top-5 h-3 w-3 rounded-full bg-teal-500 ring-4 ring-white sm:left-[1.05rem] sm:top-6" />
                <div className="pl-8 sm:pl-10">
                  <div className="flex flex-wrap items-center gap-2">
                    <ActionBadge action={row.action} />
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">
                      {row.entity}
                    </span>
                    <span className="ml-auto text-xs tabular-nums text-slate-500">
                      {row.created_at
                        ? new Date(row.created_at).toLocaleString('en-NZ')
                        : '—'}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {row.documentNumericId != null
                          ? `Record #${row.documentNumericId}`
                          : 'Record change'}
                      </p>
                      <p className="mt-0.5 max-w-xl break-all font-mono text-[11px] text-slate-400">
                        {row.documentId || '—'}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-xs font-semibold capitalize text-slate-700">
                        {row.actorRole || 'system'}
                      </p>
                      <p className="max-w-[220px] break-all font-mono text-[11px] text-slate-400 sm:ml-auto">
                        {row.actorId || '—'}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-teal-700 transition group-hover:text-teal-600">
                        View details →
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-6">
            <AdminPagination
              basePath="/admin/audit"
              page={page}
              pageSize={pageSize}
              total={total}
              params={{ entity, action, q }}
              defaultPageSize={10}
            />
          </div>
        </>
      )}
    </AdminOpsShell>
  )
}
