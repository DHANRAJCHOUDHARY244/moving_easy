'use client'

import { useEffect, useMemo, useState } from 'react'
import { Map as MapIcon, ChevronDown, ChevronUp } from 'lucide-react'
import JobRouteMap from '@/components/jobs/JobRouteMap'
import RouteNavBar from '@/components/maps/RouteNavBar'
import { routeFromJob } from '@/lib/routing/routeFromJob'
import { apiPost } from '@/lib/api/client'

function hasCoords(job) {
  return (
    job &&
    job.pickup_lat != null &&
    job.pickup_lng != null &&
    job.delivery_lat != null &&
    job.delivery_lng != null &&
    Number.isFinite(Number(job.pickup_lat)) &&
    Number.isFinite(Number(job.pickup_lng)) &&
    Number.isFinite(Number(job.delivery_lat)) &&
    Number.isFinite(Number(job.delivery_lng))
  )
}

/**
 * Collapsible OpenStreetMap preview with pickup→delivery driving route,
 * turn summary, and Open in Maps links.
 */
export default function BookingRouteMapCard({
  job,
  defaultOpen = false,
  height = '220px',
  className = '',
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [jobState, setJobState] = useState(job)

  useEffect(() => {
    setJobState(job)
  }, [job])

  const initialRoute = useMemo(() => routeFromJob(jobState), [jobState])

  useEffect(() => {
    if (!open || !jobState?.id || initialRoute) return
    let cancelled = false
    apiPost(`/api/jobs/${jobState.id}/route`, {})
      .then((data) => {
        if (cancelled || !data?.job) return
        setJobState((prev) => ({ ...prev, ...data.job }))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [open, jobState?.id, initialRoute])

  if (!hasCoords(jobState)) return null

  const liveRoute = initialRoute

  return (
    <div
      className={`overflow-hidden rounded-xl border border-teal-100 bg-white ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-semibold text-teal-800 hover:bg-teal-50/60"
      >
        <span className="inline-flex items-center gap-1.5">
          <MapIcon size={14} />
          Street map · road route
          {liveRoute ? (
            <span className="rounded-full bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-teal-800">
              {(liveRoute.distanceMeters / 1000).toFixed(1)} km
            </span>
          ) : null}
        </span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open ? (
        <div className="space-y-2 border-t border-teal-50 p-2">
          <JobRouteMap
            pickupAddress={jobState.pickup_address || 'Pickup'}
            pickupLat={Number(jobState.pickup_lat)}
            pickupLng={Number(jobState.pickup_lng)}
            deliveryAddress={jobState.delivery_address || 'Delivery'}
            deliveryLat={Number(jobState.delivery_lat)}
            deliveryLng={Number(jobState.delivery_lng)}
            showRoute
            initialRoute={liveRoute}
            interactive
            height={height}
          />
          {liveRoute ? (
            <RouteNavBar
              route={liveRoute}
              pickupLat={jobState.pickup_lat}
              pickupLng={jobState.pickup_lng}
              deliveryLat={jobState.delivery_lat}
              deliveryLng={jobState.delivery_lng}
              pickupAddress={jobState.pickup_address}
              deliveryAddress={jobState.delivery_address}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
