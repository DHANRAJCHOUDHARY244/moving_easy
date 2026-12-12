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
import {
  MARKETING_AVG_RATING,
  MARKETING_REVIEW_COUNT,
} from '@/lib/marketing-reviews'

function Skeleton({ className = '' }) {
  return (
    <div className={`animate-pulse bg-[#e8e8e8] rounded-2xl ${className}`} />
  )
}

function HeroWithRating({ isCarrier }) {
  return (
    <MovingHero
      reviewCount={MARKETING_REVIEW_COUNT}
      avgRating={MARKETING_AVG_RATING}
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