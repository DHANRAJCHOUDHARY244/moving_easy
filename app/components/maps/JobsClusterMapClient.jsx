'use client'

import dynamic from 'next/dynamic'

const JobsClusterMap = dynamic(() => import('@/components/maps/JobsClusterMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[340px] items-center justify-center rounded-xl border border-dashed border-teal-200 bg-teal-50/40 text-sm text-slate-400">
      Loading map…
    </div>
  ),
})

/**
 * Client-only wrapper so Server Components can render the Leaflet map
 * without `ssr: false` on next/dynamic (forbidden in RSC).
 */
export default function JobsClusterMapClient(props) {
  return <JobsClusterMap {...props} />
}
