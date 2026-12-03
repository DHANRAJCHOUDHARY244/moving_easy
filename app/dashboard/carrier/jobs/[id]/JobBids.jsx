'use client'

import { useState } from 'react'
import { ChevronDown, MessageSquare } from 'lucide-react'
import { formatMoney } from '@/lib/quotes'
import PaginatedItems from '@/components/PaginatedItems'

// Every live bid on the job, cheapest first. The carrier's own row expands
// into a preview of their quote as the customer sees it (passed as children).
export default function JobBids({
  bids,
  title,
  children,
  defaultOpen = false,
  hideHeader = false,
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section className={hideHeader ? '' : 'mb-6'}>
      {!hideHeader && title ? (
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <p className="text-xs text-gray-400">
            {bids.length} bid{bids.length === 1 ? '' : 's'}
          </p>
        </div>
      ) : null}

      <PaginatedItems items={bids} resetKey="bids">
        {(pageBids) => (
      <ol className="space-y-2">
        {pageBids.map((bid) => {
          const isOpen = bid.isMine && open
          return (
            <li key={bid.id}>
              <div
                role={bid.isMine ? 'button' : undefined}
                tabIndex={bid.isMine ? 0 : undefined}
                onClick={bid.isMine ? () => setOpen((o) => !o) : undefined}
                onKeyDown={
                  bid.isMine
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setOpen((o) => !o)
                        }
                      }
                    : undefined
                }
                className={`flex flex-col gap-2 rounded-xl px-3 py-3 text-sm transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3 ${
                  bid.isMine
                    ? `cursor-pointer border border-teal-500 bg-teal-50/70 shadow-[0_8px_24px_-16px_rgba(13,148,136,0.55)] hover:bg-teal-50 ${isOpen ? 'rounded-b-none' : ''}`
                    : 'border border-zinc-100 bg-zinc-50/90'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="w-5 shrink-0 text-xs text-gray-400">
                    {bids.indexOf(bid) + 1}.
                  </span>
                  <span className="truncate font-medium text-gray-900">{bid.name}</span>
                  {bid.rating > 0 && (
                    <span className="rounded bg-gray-900 px-1 py-px text-[10px] font-bold text-white">
                      {Number(bid.rating).toFixed(1)}
                    </span>
                  )}
                  {bid.isMine && (
                    <span className="rounded-full bg-teal-600 px-2 py-px text-[10px] font-semibold uppercase tracking-wide text-white">
                      You
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3 pl-7 sm:pl-0 sm:justify-end">
                  {bid.messages > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                      <MessageSquare size={12} />
                      {bid.messages}
                    </span>
                  )}
                  {Number.isFinite(Number(bid.price)) ? (
                    <span
                      className={`font-semibold tabular-nums ${
                        bid.isMine ? 'text-teal-800' : 'text-gray-900'
                      }`}
                    >
                      {formatMoney(Number(bid.price))}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-gray-400">—</span>
                  )}
                  {bid.isMine && (
                    <ChevronDown
                      size={16}
                      className={`text-teal-700 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  )}
                </div>
              </div>
              {isOpen && (
                <div className="rounded-b-lg border border-t-0 border-teal-500 bg-white">
                  {children}
                </div>
              )}
            </li>
          )
        })}
      </ol>
        )}
      </PaginatedItems>
    </section>
  )
}
