/**
 * `<RoutePolyline />` — Driving route with a short draw-in animation.
 */

'use client'

import { memo, useEffect, useMemo, useState } from 'react'
import { Polyline } from 'react-leaflet'
import type { RouteData } from '@/types/routing'

interface RoutePolylineProps {
  route: RouteData
  routeColor?: string
  routeWeight?: number
  routeOpacity?: number
}

const RoutePolyline = memo(function RoutePolyline({
  route,
  routeColor = '#0f766e',
  routeWeight = 5,
  routeOpacity = 0.88,
}: RoutePolylineProps) {
  const isDirect = route.via === 'direct'
  const color = isDirect ? '#64748b' : routeColor
  const leafletCoords: [number, number][] = useMemo(
    () => route.coordinates.map(([lng, lat]) => [lat, lng]),
    [route.coordinates],
  )

  const [visibleCount, setVisibleCount] = useState(
    Math.min(2, leafletCoords.length),
  )

  useEffect(() => {
    setVisibleCount(Math.min(2, leafletCoords.length))
    if (leafletCoords.length <= 2) return
    const total = leafletCoords.length
    const steps = Math.min(36, total)
    let step = 0
    const id = window.setInterval(() => {
      step += 1
      const next = Math.max(
        2,
        Math.round((step / steps) * total),
      )
      setVisibleCount(next)
      if (step >= steps) window.clearInterval(id)
    }, 28)
    return () => window.clearInterval(id)
  }, [leafletCoords])

  const drawn = leafletCoords.slice(0, visibleCount)

  return (
    <>
      <Polyline
        positions={leafletCoords}
        pathOptions={{
          color,
          weight: routeWeight + 6,
          opacity: 0.12,
          lineCap: 'round',
          lineJoin: 'round',
        }}
      />
      <Polyline
        positions={drawn}
        pathOptions={{
          color,
          weight: isDirect ? Math.max(3, routeWeight - 1) : routeWeight,
          opacity: routeOpacity,
          lineCap: 'round',
          lineJoin: 'round',
          dashArray: isDirect ? '10 10' : undefined,
        }}
      />
    </>
  )
})

export default RoutePolyline
