/**
 * `useRoute` — fetches a driving route via the Moving Easy routing proxy.
 * Accepts an optional `initialRoute` (persisted on the job) to skip the network.
 *
 * @module hooks/useRoute
 */

'use client'

import { useEffect, useRef, useState } from 'react'
import { fetchRoute } from '@/lib/routing/openRouteService'
import { isValidLatLng } from '@/types/maps'
import type { Location } from '@/types/maps'
import type { RouteData, UseRouteOptions } from '@/types/routing'

export type UseRouteExtraOptions = UseRouteOptions & {
  /** Already-persisted route from the job — used immediately, no fetch. */
  initialRoute?: RouteData | null
}

export function useRoute(
  pickup: Location | null | undefined,
  delivery: Location | null | undefined,
  options: UseRouteExtraOptions = {},
) {
  const { apiKey, apiUrl, initialRoute = null } = options

  const [route, setRoute] = useState<RouteData | null>(initialRoute)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const hasValidLocations = Boolean(
    pickup &&
      delivery &&
      isValidLatLng({ lat: pickup.latitude, lng: pickup.longitude }) &&
      isValidLatLng({ lat: delivery.latitude, lng: delivery.longitude }),
  )

  const initialKey = initialRoute?.coordinates?.length
    ? `${initialRoute.coordinates.length}:${initialRoute.distanceMeters}:${initialRoute.durationSeconds}`
    : ''

  useEffect(() => {
    if (initialRoute?.coordinates?.length) {
      setRoute(initialRoute)
      setLoading(false)
      setError(null)
      return
    }

    if (!hasValidLocations) return

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    let cancelled = false
    setLoading(true)
    setError(null)

    // Debounce pin/address moves so we don't spam routing APIs
    const timer = window.setTimeout(async () => {
      try {
        const result = await fetchRoute(
          pickup!.latitude,
          pickup!.longitude,
          delivery!.latitude,
          delivery!.longitude,
          controller.signal,
          apiKey,
          apiUrl,
        )

        if (!cancelled) {
          setRoute(result)
          setLoading(false)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return

        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Failed to fetch route'
          setError(message)
          setRoute(null)
          setLoading(false)
        }
      }
    }, 400)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
    // initialKey tracks server leg updates without depending on object identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hasValidLocations,
    pickup?.latitude,
    pickup?.longitude,
    delivery?.latitude,
    delivery?.longitude,
    apiKey,
    apiUrl,
    initialKey,
  ])

  if (!hasValidLocations && !initialRoute) {
    return { route: null, loading: false, error: null }
  }
  return { route, loading, error }
}
