import Link from 'next/link'
import { getDb } from '@/lib/db'
import AdminPagination, { parseAdminPage } from '../AdminPagination'
import { AUDIT_SKIP_COLLECTIONS } from '@/lib/plugins/audit'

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
    sizes: [10, 25, 50],
  })

  const db = getDb()

  // Exclude auth noise even if older rows exist
  let query = db
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .not('entity', 'in', [...AUDIT_SKIP_COLLECTIONS])
    .order('created_at', { ascending: false })

  if (entity && !AUDIT_SKIP_COLLECTIONS.has(entity)) {
    query = query.eq('entity', entity)
  }
  if (action) query = query.eq('action', action)

  // Text search is applied after fetch for the current page window only when
  // empty; for q we fetch a wider slice then filter (best-effort).
  let logs = []
  let total = 0

  if (q) {
    const { data: rows } = await query.limit(500)
    const needle = q.toLowerCase()
    const filtered = (rows ?? []).filter((row) => {
      if (AUDIT_SKIP_COLLECTIONS.has(row.entity)) return false
      const hay = [
        row.entity,
        row.action,
        row.documentId,
        row.documentNumericId,
        row.actorId,
        row.actorRole,
        JSON.stringify(row.meta || {}),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(needle)
    })
    total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
    if (page > totalPages) page = totalPages
    const from = (page - 1) * pageSize
    logs = filtered.slice(from, from + pageSize)
  } else {
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    let { data: rows, count } = await query.range(from, to)
    total = count ?? 0
    const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
    if (page > totalPages && total > 0) {
      page = totalPages
      const retryFrom = (page - 1) * pageSize
      const retry = await db
        .from('audit_logs')
        .select('*', { count: 'exact' })
        .not('entity', 'in', [...AUDIT_SKIP_COLLECTIONS])
        .order('created_at', { ascending: false })
        .range(retryFrom, retryFrom + pageSize - 1)
      rows = retry.data
      total = retry.count ?? total
    }
    logs = (rows ?? []).filter((r) => !AUDIT_SKIP_COLLECTIONS.has(r.entity))
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold">Audit history</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Valid business events only — refresh tokens and OTP noise are
            excluded.
          </p>
        </div>
        <form className="flex flex-wrap items-center gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search id / actor / meta"
            className="w-48 rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          />
          <select
            name="entity"
            defaultValue={entity}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            <option value="">All entities</option>
            {ENTITY_OPTIONS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
          <select
            name="action"
            defaultValue={action}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            <option value="">All actions</option>
            {ACTION_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            name="pageSize"
            defaultValue={String(pageSize)}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white"
          >
            Filter
          </button>
          {(entity || action || q || pageSize !== 10) && (
            <Link href="/admin/audit" className="text-sm text-zinc-500 underline">
              Clear
            </Link>
          )}
        </form>
      </div>

      {!logs.length ? (
        <p className="py-20 text-center text-sm text-zinc-400">
          No audit events yet.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-zinc-50 text-left text-zinc-500">
                <tr>
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">When</th>
                  <th className="px-3 py-2 font-medium">Action</th>
                  <th className="px-3 py-2 font-medium">Entity</th>
                  <th className="px-3 py-2 font-medium">Document</th>
                  <th className="px-3 py-2 font-medium">Actor</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((row) => (
                  <tr key={row.id} className="border-t border-zinc-100 align-top">
                    <td className="px-3 py-2 tabular-nums text-zinc-400">
                      {row.numericId ?? '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-zinc-600">
                      {row.created_at
                        ? new Date(row.created_at).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium">
                        {row.action}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{row.entity}</td>
                    <td className="break-all px-3 py-2 font-mono text-xs">
                      {row.documentNumericId != null
                        ? `#${row.documentNumericId}`
                        : ''}
                      {row.documentNumericId != null && row.documentId
                        ? ' · '
                        : ''}
                      {row.documentId || '—'}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      <div>{row.actorRole || 'system'}</div>
                      <div className="break-all font-mono text-zinc-400">
                        {row.actorId || '—'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination
            basePath="/admin/audit"
            page={page}
            pageSize={pageSize}
            total={total}
            params={{ entity, action, q }}
          />
        </>
      )}
    </div>
  )
}
