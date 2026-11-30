'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  Circle,
  ChevronRight,
  ChevronDown,
  Sparkles,
} from 'lucide-react'

// Guides the carrier through each missing section with clear CTAs.
// Collapsible accordion — keeps the dashboard compact while still guiding completion.
export default function ProfileChecklist({
  checklist,
  title = 'Complete your profile',
  intro = 'Finish every step below. Tap a missing item to jump straight to that settings section.',
  onSelectTab,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen)

  if (!checklist) return null
  const { items, doneCount, total, percent, complete } = checklist
  if (complete) {
    return (
      <section className="mb-6 rounded-xl border border-teal-200 bg-teal-50/70 p-5">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-teal-700" />
          <h2 className="text-base font-bold text-teal-950">Profile complete</h2>
        </div>
        <p className="mt-1 text-sm text-teal-900">
          All {total} steps are done ({percent}%). Waiting for admin approval if
          you are still pending.
        </p>
      </section>
    )
  }

  const missingCount = total - doneCount

  return (
    <section className="mb-6 rounded-xl border border-amber-200 bg-amber-50/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-3 p-4 sm:p-5 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-gray-900">{title}</h2>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              {doneCount}/{total} · {percent}%
            </span>
          </div>
          <p className="mt-0.5 max-w-xl text-sm text-gray-600">
            {open
              ? intro
              : `${missingCount} step${missingCount === 1 ? '' : 's'} left — tap to expand`}
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-amber-100">
            <div
              className="h-full rounded-full bg-teal-600 transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
        <ChevronDown
          size={20}
          className={`mt-1 shrink-0 text-amber-800 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul className="space-y-2 border-t border-amber-200/70 px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
          {items.map((item) =>
            item.done ? (
              <li
                key={item.key}
                className="flex items-start gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-400"
              >
                <CheckCircle2
                  size={16}
                  className="mt-0.5 shrink-0 text-teal-600"
                />
                <span className="line-through">{item.label}</span>
              </li>
            ) : (
              <li key={item.key}>
                {typeof onSelectTab === 'function' ? (
                  <button
                    type="button"
                    onClick={() => onSelectTab(item.tab || 'profile')}
                    className="flex w-full items-start gap-2.5 rounded-xl bg-white px-3 py-3 text-left text-sm text-gray-800 ring-1 ring-amber-200 transition-colors hover:ring-teal-500"
                  >
                    <Circle
                      size={16}
                      className="mt-0.5 shrink-0 text-amber-500"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold text-zinc-900 block">
                        {item.label}
                      </span>
                      {item.hint && (
                        <span className="mt-0.5 block text-xs text-zinc-500">
                          {item.hint}
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 shrink-0 mt-0.5">
                      Fill <ChevronRight size={14} />
                    </span>
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    className="flex items-start gap-2.5 rounded-xl bg-white px-3 py-3 text-sm text-gray-800 ring-1 ring-amber-200 transition-colors hover:ring-teal-500"
                  >
                    <Circle
                      size={16}
                      className="mt-0.5 shrink-0 text-amber-500"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold text-zinc-900 block">
                        {item.label}
                      </span>
                      {item.hint && (
                        <span className="mt-0.5 block text-xs text-zinc-500">
                          {item.hint}
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 shrink-0 mt-0.5">
                      Fill <ChevronRight size={14} />
                    </span>
                  </Link>
                )}
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  )
}
