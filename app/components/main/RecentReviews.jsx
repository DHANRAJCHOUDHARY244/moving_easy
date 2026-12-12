import Link from 'next/link'
import RecentReviewsAnimated from './RecentReviewsAnimated'
import { MARKETING_REVIEWS } from '@/lib/marketing-reviews'

export default function RecentReviews() {
  const prepared = MARKETING_REVIEWS.map((r) => ({
    id: r.id,
    rating: r.score,
    comment: r.text,
    timeAgo: r.ago,
    carrierId: null,
    carrierName: r.name,
    route: { from: r.from, to: r.destination },
  }))

  return (
    <section className="py-20 px-4 bg-gray-50">
      <div className="max-w-[1600px] mx-auto">
        <h2 className="text-3xl font-black tracking-tight text-gray-900 mb-2">
          What our customers say
        </h2>
        <p className="text-gray-400 text-sm mb-8">
          Real reviews from real moves across New Zealand.
        </p>

        <RecentReviewsAnimated reviews={prepared} />

        <div className="mt-10 text-center">
          <Link
            href="/reviews"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900 hover:underline"
          >
            Load more reviews →
          </Link>
        </div>
      </div>
    </section>
  )
}
