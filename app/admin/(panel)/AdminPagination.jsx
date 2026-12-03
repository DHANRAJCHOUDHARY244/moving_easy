import Link from 'next/link'

/**
 * Shared admin list pagination. Default page size is 10.
 * `basePath` e.g. "/admin/jobs"
 * `params` extra query keys to preserve (status, q, entity, …)
 */
export default function AdminPagination({
  basePath,
  page,
  pageSize = 10,
  total,
  params = {},
  defaultPageSize = 10,
}) {
  const totalPages = Math.max(1, Math.ceil((total || 0) / pageSize) || 1)
  const safePage = Math.min(Math.max(1, page || 1), totalPages)
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1
  const to = Math.min(safePage * pageSize, total)

  function hrefFor(p) {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params || {})) {
      if (v == null || v === '' || v === 'all') continue
      qs.set(k, String(v))
    }
    if (pageSize !== defaultPageSize) qs.set('pageSize', String(pageSize))
    if (p > 1) qs.set('page', String(p))
    const s = qs.toString()
    return s ? `${basePath}?${s}` : basePath
  }

  const btn =
    'inline-flex items-center justify-center min-w-[2.25rem] h-9 px-3 rounded-xl border text-sm font-semibold transition-colors'
  const idle =
    'border-teal-100 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800'
  const active =
    'border-teal-600 bg-teal-600 text-white shadow-sm shadow-teal-600/25'

  const windowSize = 5
  let start = Math.max(1, safePage - Math.floor(windowSize / 2))
  let end = Math.min(totalPages, start + windowSize - 1)
  start = Math.max(1, end - windowSize + 1)
  const pages = []
  for (let i = start; i <= end; i++) pages.push(i)

  return (
    <div className="mt-4 flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        Showing <span className="font-medium text-slate-700">{from}</span>–
        <span className="font-medium text-slate-700">{to}</span> of{' '}
        <span className="font-medium text-slate-700">{total}</span>
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        {safePage <= 1 ? (
          <span className={`${btn} ${idle} opacity-40`}>Prev</span>
        ) : (
          <Link href={hrefFor(safePage - 1)} className={`${btn} ${idle}`}>
            Prev
          </Link>
        )}
        {start > 1 && (
          <>
            <Link href={hrefFor(1)} className={`${btn} ${idle}`}>
              1
            </Link>
            {start > 2 && <span className="px-1 text-slate-400">…</span>}
          </>
        )}
        {pages.map((p) =>
          p === safePage ? (
            <span key={p} className={`${btn} ${active}`}>
              {p}
            </span>
          ) : (
            <Link key={p} href={hrefFor(p)} className={`${btn} ${idle}`}>
              {p}
            </Link>
          ),
        )}
        {end < totalPages && (
          <>
            {end < totalPages - 1 && (
              <span className="px-1 text-slate-400">…</span>
            )}
            <Link href={hrefFor(totalPages)} className={`${btn} ${idle}`}>
              {totalPages}
            </Link>
          </>
        )}
        {safePage >= totalPages ? (
          <span className={`${btn} ${idle} opacity-40`}>Next</span>
        ) : (
          <Link href={hrefFor(safePage + 1)} className={`${btn} ${idle}`}>
            Next
          </Link>
        )}
      </div>
    </div>
  )
}

export function parseAdminPage(sp, { defaultSize = 10, sizes = [10, 25, 50] } = {}) {
  const pageSizeRaw = Number(sp?.pageSize)
  const pageSize = sizes.includes(pageSizeRaw) ? pageSizeRaw : defaultSize
  const page = Math.max(1, Number(sp?.page) || 1)
  return { page, pageSize }
}
