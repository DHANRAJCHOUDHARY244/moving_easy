'use client'

import dynamic from 'next/dynamic'

const ShipmentMap = dynamic(() => import('@/components/shipment/ShipmentMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[240px] w-full animate-pulse bg-slate-100" />
  ),
})

export default function JobRouteMap(props) {
  return <ShipmentMap {...props} />
}
