'use client'

import PaginatedItems from '@/components/PaginatedItems'

export default function CarrierReviewsList({ reviews = [] }) {
  if (!reviews.length) {
    return (
      <p className="py-4 text-center text-sm text-zinc-400">No reviews yet.</p>
    )
  }

  return (
    <PaginatedItems items={reviews} resetKey="carrier-reviews" pageSize={5}>
      {(pageReviews) => (
        <div className="space-y-2">
          {pageReviews.map((r, i) => {
            const pickupCity = r.jobs?.pickup_address?.split(',')[0]?.trim()
            const deliveryCity = r.jobs?.delivery_address?.split(',')[0]?.trim()
            const route =
              pickupCity && deliveryCity
                ? `${pickupCity} → ${deliveryCity}`
                : null
            const reviewDate = new Date(r.created_at).toLocaleDateString(
              'en-NZ',
              { day: 'numeric', month: 'short', year: 'numeric' },
            )

            return (
              <article
                key={r.id || i}
                className="rounded-xl border border-zinc-100 bg-zinc-50/80 p-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-sm font-black text-white">
                    {r.rating}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-zinc-900">
                      {route || 'Move completed'}
                    </p>
                    <p className="text-[11px] text-zinc-400">{reviewDate}</p>
                  </div>
                </div>
                {r.comment ? (
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    {r.comment}
                  </p>
                ) : null}
              </article>
            )
          })}
        </div>
      )}
    </PaginatedItems>
  )
}
