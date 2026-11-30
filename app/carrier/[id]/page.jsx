import { createClient } from '@/lib/db'
import Link from 'next/link'
import Image from 'next/image'
import ExpandableDescription from './ExpandableDescription'
import CarrierReviewsList from './CarrierReviewsList'

export default async function CarrierProfilePage({ params }) {
  const supabase = await createClient()
  const { id } = await params

  const [
    { data: carrier },
    { data: reviews, count: reviewCount },
    { count: totalJobs },
  ] = await Promise.all([
    supabase.from('carrier_profiles').select('*').eq('id', id).single(),
    supabase
      .from('reviews')
      .select('*, jobs(type, pickup_address, delivery_address)', {
        count: 'exact',
      })
      .eq('carrier_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('carrier_id', id)
      .eq('status', 'completed'),
  ])

  if (!carrier) {
    return (
      <p className="px-4 py-16 text-center text-sm text-zinc-400">
        Carrier not found.
      </p>
    )
  }

  const avgRating = reviews?.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null

  const paymentMethods = carrier.payment_methods ?? []
  const serviceCategories = carrier.service_categories ?? []
  const carrierPhotos = carrier.photos ?? []
  const verified = carrier.application_status === 'active'

  return (
    <div className="mx-auto max-w-5xl px-3 pb-28 pt-4 sm:px-4 sm:pb-10 sm:pt-8">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_280px] lg:gap-5 lg:items-start">
        {/* Main column */}
        <div className="space-y-3">
          {/* Hero + identity card */}
          <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            {carrierPhotos[0] ? (
              <div className="relative aspect-[16/9] max-h-48 w-full bg-zinc-100 sm:max-h-56 sm:aspect-video">
                <Image
                  src={carrierPhotos[0]}
                  alt={carrier.public_name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  priority
                />
              </div>
            ) : null}

            {carrierPhotos.length > 1 ? (
              <div className="flex gap-1.5 overflow-x-auto px-3 pt-2 scrollbar-hide">
                {carrierPhotos.slice(1, 7).map((photo, i) => (
                  <div
                    key={i}
                    className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100 sm:h-16 sm:w-16"
                  >
                    <Image
                      src={photo}
                      alt={`${carrier.public_name} ${i + 2}`}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                ))}
              </div>
            ) : null}

            <div className="p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-black text-zinc-900 sm:text-2xl">
                    {carrier.public_name}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {verified ? (
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                        ✓ Verified
                      </span>
                    ) : null}
                    {carrier.city ? (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                        {carrier.city}
                      </span>
                    ) : null}
                  </div>
                </div>
                {avgRating ? (
                  <div className="shrink-0 rounded-xl bg-zinc-900 px-3 py-2 text-center text-white">
                    <p className="text-xl font-black leading-none">{avgRating}</p>
                    <p className="mt-0.5 text-[10px] text-zinc-300">/10</p>
                  </div>
                ) : null}
              </div>

              {/* Compact stats row */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-zinc-50 px-2.5 py-2 text-center">
                  <p className="text-sm font-bold tabular-nums text-zinc-900">
                    {avgRating || '—'}
                  </p>
                  <p className="text-[10px] text-zinc-500">Rating</p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-2.5 py-2 text-center">
                  <p className="text-sm font-bold tabular-nums text-zinc-900">
                    {reviewCount ?? 0}
                  </p>
                  <p className="text-[10px] text-zinc-500">Reviews</p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-2.5 py-2 text-center">
                  <p className="text-sm font-bold tabular-nums text-zinc-900">
                    {Number(totalJobs ?? 0).toLocaleString('en-NZ')}
                  </p>
                  <p className="text-[10px] text-zinc-500">Jobs done</p>
                </div>
              </div>
            </div>
          </section>

          {/* About */}
          {carrier.profile_description ? (
            <section className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-4">
              <h2 className="mb-2 text-sm font-bold text-zinc-900">About</h2>
              <ExpandableDescription
                name={carrier.public_name}
                description={carrier.profile_description}
                compact
              />
            </section>
          ) : null}

          {/* Services + payment — one compact card */}
          {(serviceCategories.length > 0 || paymentMethods.length > 0) && (
            <section className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-4">
              {serviceCategories.length > 0 ? (
                <div className={paymentMethods.length ? 'mb-3' : ''}>
                  <h2 className="mb-2 text-sm font-bold text-zinc-900">
                    Services
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {serviceCategories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold capitalize text-zinc-700"
                      >
                        {cat.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              {paymentMethods.length > 0 ? (
                <div>
                  <h2 className="mb-1.5 text-sm font-bold text-zinc-900">
                    Payment
                  </h2>
                  <p className="text-xs leading-relaxed text-zinc-600">
                    {paymentMethods.join(' · ')}
                  </p>
                </div>
              ) : null}
            </section>
          )}

          {/* Reviews */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-4">
            <h2 className="mb-3 text-sm font-bold text-zinc-900">
              Reviews{reviewCount ? ` · ${reviewCount}` : ''}
            </h2>
            <CarrierReviewsList reviews={reviews ?? []} />
          </section>
        </div>

        {/* Desktop sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            {avgRating ? (
              <div className="mb-3 flex items-end gap-2">
                <p className="text-4xl font-black leading-none text-zinc-900">
                  {avgRating}
                </p>
                <p className="pb-1 text-xs text-zinc-400">
                  /10 · {reviewCount} reviews
                </p>
              </div>
            ) : (
              <p className="mb-3 text-sm text-zinc-400">No reviews yet</p>
            )}

            {carrier.city ? (
              <p className="mb-3 text-xs text-zinc-500">
                Based in{' '}
                <span className="font-semibold text-zinc-800">
                  {carrier.city}
                </span>
              </p>
            ) : null}

            {(totalJobs ?? 0) > 0 ? (
              <p className="mb-4 text-xs text-zinc-500">
                <span className="font-semibold text-zinc-800">
                  {Number(totalJobs).toLocaleString('en-NZ')}
                </span>{' '}
                completed jobs
              </p>
            ) : null}

            <Link
              href="/get-prices"
              className="block w-full rounded-xl bg-zinc-900 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-zinc-700"
            >
              Request this carrier
            </Link>
          </div>
        </aside>
      </div>

      {/* Mobile sticky CTA */}
      <div className="fixed inset-x-0 bottom-[calc(3.65rem+env(safe-area-inset-bottom))] z-40 border-t border-zinc-200 bg-white/95 px-3 py-2.5 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          {avgRating ? (
            <div className="shrink-0">
              <p className="text-lg font-black leading-none text-zinc-900">
                {avgRating}
              </p>
              <p className="text-[10px] text-zinc-400">/10</p>
            </div>
          ) : null}
          <Link
            href="/get-prices"
            className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-zinc-900 text-sm font-bold text-white active:scale-[0.99]"
          >
            Request this carrier
          </Link>
        </div>
      </div>
    </div>
  )
}
