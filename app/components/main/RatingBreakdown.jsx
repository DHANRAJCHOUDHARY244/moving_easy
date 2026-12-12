import RatingBreakdownAnimated from './RatingBreakdownAnimated'
import {
  MARKETING_AVG_RATING,
  MARKETING_REVIEW_COUNT,
  MARKETING_RATING_BARS,
} from '@/lib/marketing-reviews'

export default function RatingBreakdown() {
  const bins = Object.fromEntries(
    MARKETING_RATING_BARS.map((row) => [row.key, row.count]),
  )

  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-[1600px] mx-auto">
        <h2 className="text-3xl font-black tracking-tight text-gray-900 mb-2 text-center">
          New Zealand&apos;s most trusted moving marketplace
        </h2>
        <p className="text-gray-400 text-sm mb-10 text-center">
          Rated by thousands of customers across New Zealand.
        </p>
        <RatingBreakdownAnimated
          avg={MARKETING_AVG_RATING}
          total={MARKETING_REVIEW_COUNT}
          bins={bins}
        />
      </div>
    </section>
  )
}
