import Link from 'next/link'

export default function MembersPagination({
  page,
  pageSize,
  total,
  role,
  q,
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  const safePage = Math.min(Math.max(1, page), totalPages)
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1
  const to = Math.min(safePage * pageSize, total)

  function hrefFor(p) {
    const params = new URLSearchParams()
    if (role && role !== 'all') params.set('role', role)
    if (q) params.set('q', q)
    if (pageSize !== 10) params.set('pageSize', String(pageSize))
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return qs ? `/admin/members?${qs}` : '/admin/members'
  }

  const btn =
    'inline-flex items-center justify-center min-w-[2.25rem] h-9 px-3 rounded-lg border text-sm font-medium transition-colors disabled:opacity-40'
  const idle =
    'border-teal-100 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800'
  const active = 'border-teal-600 bg-teal-600 text-white shadow-sm'

  // Window of page numbers around current
  const windowSize = 5
  let start = Math.max(1, safePage - Math.floor(windowSize / 2))
  let end = Math.min(totalPages, start + windowSize - 1)
  start = Math.max(1, end - windowSize + 1)
  const pages = []
  for (let i = start; i <= end; i++) pages.push(i)

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4 px-1">
      <p className="text-sm text-gray-500">
        Showing <span className="font-medium text-gray-700">{from}</span>–
        <span className="font-medium text-gray-700">{to}</span> of{' '}
        <span className="font-medium text-gray-700">{total}</span>
      </p>
      <div className="flex items-center gap-1.5 flex-wrap">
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
            {start > 2 && <span className="px-1 text-gray-400">…</span>}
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
            {end < totalPages - 1 && <span className="px-1 text-gray-400">…</span>}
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
