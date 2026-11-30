'use client'

/** Client-side pager for filtered boards (buttons, no URL). */
export default function ClientPagination({
  page,
  pageSize = 10,
  total,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil((total || 0) / pageSize) || 1)
  const safePage = Math.min(Math.max(1, page || 1), totalPages)
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1
  const to = Math.min(safePage * pageSize, total)

  if (total <= pageSize && safePage === 1) {
    return total > 0 ? (
      <p className="mt-4 text-sm text-slate-500">
        Showing <span className="font-medium text-slate-700">{total}</span> of{' '}
        <span className="font-medium text-slate-700">{total}</span>
      </p>
    ) : null
  }

  const btn =
    'inline-flex items-center justify-center min-w-[2.25rem] h-9 px-3 rounded-lg border text-sm font-medium transition-colors'
  const idle = 'border-slate-200 bg-white text-slate-700 hover:border-teal-500'
  const active = 'border-slate-900 bg-slate-900 text-white'

  return (
    <div className="mt-4 flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        Showing <span className="font-medium text-slate-700">{from}</span>–
        <span className="font-medium text-slate-700">{to}</span> of{' '}
        <span className="font-medium text-slate-700">{total}</span>
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className={`${btn} ${idle} disabled:opacity-40`}
        >
          Prev
        </button>
        <span className={`${btn} ${active}`}>{safePage}</span>
        <span className="px-1 text-sm text-slate-400">/ {totalPages}</span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className={`${btn} ${idle} disabled:opacity-40`}
        >
          Next
        </button>
      </div>
    </div>
  )
}
