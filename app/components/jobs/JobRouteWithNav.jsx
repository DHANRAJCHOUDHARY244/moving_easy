'use client'

import { useEffect, useMemo, useState } from 'react'
import JobRouteMap from '@/components/jobs/JobRouteMap'
import RouteNavBar from '@/components/maps/RouteNavBar'
import { routeFromJob } from '@/lib/routing/routeFromJob'
import { apiPost } from '@/lib/api/client'

/**
 * Job map + road route + turn summary / Open in Maps.
 * Backfills persisted route via POST /api/jobs/:id/route when missing.
 */
export default function JobRouteWithNav({
  job,
  height = '280px',
  className = '',
  mapClassName = '',
}) {
  const [jobState, setJobState] = useState(job)
  useEffect(() => {
    setJobState(job)
  }, [job])

  const initialRoute = useMemo(() => routeFromJob(jobState), [jobState])

  useEffect(() => {
    if (!jobState?.id || initialRoute) return
    if (
      jobState.pickup_lat == null ||
      jobState.delivery_lat == null
    ) {
      return
    }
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
  }, [jobState?.id, jobState?.pickup_lat, jobState?.delivery_lat, initialRoute])

  if (
    jobState?.pickup_lat == null ||
    jobState?.pickup_lng == null ||
    jobState?.delivery_lat == null ||
    jobState?.delivery_lng == null
  ) {
    return null
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <JobRouteMap
        pickupAddress={jobState.pickup_address || 'Pickup'}
        pickupLat={Number(jobState.pickup_lat)}
        pickupLng={Number(jobState.pickup_lng)}
        deliveryAddress={jobState.delivery_address || 'Delivery'}
        deliveryLat={Number(jobState.delivery_lat)}
        deliveryLng={Number(jobState.delivery_lng)}
        pickupFloor={jobState.pickup_floor}
        deliveryFloor={jobState.delivery_floor}
        pickupAccess={jobState.item_loading}
        deliveryAccess={jobState.item_unloading}
        showRoute
        initialRoute={initialRoute}
        interactive
        height={height}
        className={mapClassName}
      />
      {initialRoute ? (
        <>
          <RouteNavBar
            route={initialRoute}
            pickupLat={jobState.pickup_lat}
            pickupLng={jobState.pickup_lng}
            deliveryLat={jobState.delivery_lat}
            deliveryLng={jobState.delivery_lng}
            pickupAddress={jobState.pickup_address}
            deliveryAddress={jobState.delivery_address}
          />
        </>
      ) : null}
    </div>
  )
}
