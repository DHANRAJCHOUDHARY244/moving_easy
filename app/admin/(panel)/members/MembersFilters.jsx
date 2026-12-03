'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'customer', label: 'Customers' },
  { value: 'carrier', label: 'Carriers' },
]

const PAGE_SIZES = [10, 25, 50, 100]

export default function MembersFilters({ role, q, pageSize }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  function update(next, { resetPage = true } = {}) {
    const params = new URLSearchParams(searchParams.toString())
    Object.entries(next).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '' || value === 'all') {
        params.delete(key)
      } else {
        params.set(key, String(value))
      }
    })
    if (resetPage) params.delete('page')
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`)
    })
  }

  return (
    <div className="mb-1 flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex w-fit gap-1 rounded-xl border border-teal-100 bg-teal-50/40 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              disabled={pending}
              onClick={() => update({ role: tab.value, q, pageSize })}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                (role || 'all') === tab.value
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-teal-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            update({
              role: role || 'all',
              q: String(form.get('q') || '').trim(),
              pageSize,
            })
          }}
        >
          <input
            name="q"
            defaultValue={q || ''}
            placeholder="Search name or phone…"
            className="w-full rounded-xl border border-teal-100 bg-white px-3 py-2 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-200"
          />
          <button
            type="submit"
            disabled={pending}
            className="shrink-0 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 hover:bg-teal-500 disabled:opacity-50"
          >
            Search
          </button>
        </form>
      </div>
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span>Rows per page</span>
        <select
          value={pageSize}
          disabled={pending}
          onChange={(e) =>
            update({ role: role || 'all', q, pageSize: e.target.value })
          }
          className="rounded-xl border border-teal-100 bg-white px-2 py-1.5 text-sm outline-none focus:border-teal-400"
        >
          {PAGE_SIZES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
