import { Suspense } from 'react'
import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import MovingHero from '@/components/main/MovingHero'
import PopularServices from '@/components/main/PopularServices'
import RecentReviews from '@/components/main/RecentReviews'
import RatingBreakdown from '@/components/main/RatingBreakdown'
import WhyChooseUs from '@/components/main/WhyChooseUs'
import HowItWorks from '@/components/main/HowItWorks'
import FAQSection from '@/components/FAQSection'
import CTASectionAnimated from '@/components/main/CTASectionAnimated'

function Skeleton({ className = '' }) {
  return (
    <div className={`animate-pulse bg-[#e8e8e8] rounded-2xl ${className}`} />
  )
}

async function HeroWithRating({ isCarrier }) {
  let avgRating = null
  let reviewCount = 0

  try {
    const data = await serverApiJson('/api/pages/home')
    const ratings = Array.isArray(data?.ratings) ? data.ratings : []
    reviewCount = Number(data?.reviewCount) || ratings.length || 0
    if (ratings.length > 0) {
      const sum = ratings.reduce((s, r) => s + (Number(r) || 0), 0)
      const avg = sum / ratings.length
      avgRating = Number.isFinite(avg) ? avg : null
    }
  } catch (err) {
    console.error('[HeroWithRating]', err?.message || err)
  }

  return (
    <MovingHero
      reviewCount={reviewCount}
      avgRating={avgRating}
      isCarrier={isCarrier}
    />
  )
}

export default async function Home() {
  let isCarrier = false
  try {
    const user = await getAuthUser()
    if (user) {
      const data = await serverApiJson('/api/pages/home')
      isCarrier = data?.profileRole === 'carrier'
    }
  } catch (err) {
    console.error('[Home auth]', err?.message || err)
  }

  return (
    <>
      <Suspense
        fallback={<Skeleton className="min-h-[100svh] w-full rounded-none" />}
      >
        <HeroWithRating isCarrier={isCarrier} />
      </Suspense>

      {!isCarrier && <PopularServices />}

      <Suspense
        fallback={
          <div className="bg-[#fafafa] py-20 px-4">
            <Skeleton className="h-64 w-full max-w-[1600px] mx-auto" />
          </div>
        }
      >
        <RecentReviews />
      </Suspense>

      <Suspense
        fallback={
          <div className="bg-white py-20 px-4">
            <Skeleton className="h-48 w-full max-w-lg mx-auto" />
          </div>
        }
      >
        <RatingBreakdown />
      </Suspense>

      <WhyChooseUs />
      <HowItWorks />
      <FAQSection />

      <CTASectionAnimated />
    </>
  )
}