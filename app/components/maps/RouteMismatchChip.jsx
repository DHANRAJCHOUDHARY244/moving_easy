'use client'

import { AlertTriangle } from 'lucide-react'
import { routeMismatch } from '@/lib/maps/geo'

export default function RouteMismatchChip({
  routeDistanceM,
  haversineKm,
  className = '',
}) {
  const m = routeMismatch({ routeDistanceM, haversineKm })
  if (!m.mismatched) return null

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 ring-1 ring-amber-200 ${className}`}
      title={`Driving ${m.routeKm?.toFixed(1)} km vs straight-line ${m.approxKm?.toFixed(1)} km`}
    >
      <AlertTriangle size={10} />
      Route +{Math.round((m.deltaPct || 0) * 100)}% vs estimate
    </span>
  )
}
