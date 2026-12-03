import { serverApiJson } from '@/lib/server-api'
import RatingBreakdownAnimated from './RatingBreakdownAnimated'

export default async function RatingBreakdown() {
  let ratings = null
  try {
    const data = await serverApiJson('/api/pages/home')
    ratings = Array.isArray(data?.ratings) ? data.ratings : null
  } catch (err) {
    console.error('[RatingBreakdown]', err?.message || err)
    return null
  }

  if (!ratings || ratings.length === 0) return null

  const total = ratings.length
  const avg =
    ratings.reduce((s, r) => s + (Number(r) || 0), 0) / total
  if (!Number.isFinite(avg)) return null

  const bins = { excellent: 0, great: 0, average: 0, poor: 0 }
  ratings.forEach((rating) => {
    const r = Number(rating) || 0
    if (r >= 8) bins.excellent++
    else if (r >= 6) bins.great++
    else if (r >= 4) bins.average++
    else bins.poor++
  })

  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-[1600px] mx-auto">
        <h2 className="text-3xl font-black tracking-tight text-gray-900 mb-2 text-center">
          New Zealand&apos;s most trusted moving marketplace
        </h2>
        <p className="text-gray-400 text-sm mb-10 text-center">
          Rated by thousands of customers across New Zealand.
        </p>
        <RatingBreakdownAnimated avg={avg} total={total} bins={bins} />
      </div>
    </section>
  )
}