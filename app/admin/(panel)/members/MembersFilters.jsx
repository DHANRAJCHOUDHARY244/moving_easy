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
    <div className="flex flex-col gap-3 mb-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-white border border-gray-200 rounded-lg p-1 w-fit">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              disabled={pending}
              onClick={() => update({ role: tab.value, q, pageSize })}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                (role || 'all') === tab.value
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <form
          className="flex-1 flex gap-2"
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
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={pending}
            className="shrink-0 px-4 py-2 text-sm font-semibold rounded-lg bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-50"
          >
            Search
          </button>
        </form>
      </div>
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <span>Rows per page</span>
        <select
          value={pageSize}
          disabled={pending}
          onChange={(e) =>
            update({ role: role || 'all', q, pageSize: e.target.value })
          }
          className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white"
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
