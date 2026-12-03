/**
 * Driving-route client — prefers Moving Easy backend proxy
 * (`POST /api/routing/directions`) so keys and OSRM stay server-side.
 *
 * Falls back to public OSRM only if the proxy is unreachable (dev edge case).
 *
 * @module lib/routing/openRouteService
 */

import type { RouteData } from '@/types/routing'
import { apiPost } from '@/lib/api/client'

export { routeFromJob } from './routeFromJob'

const routeCache = new Map<string, { data: RouteData; expiresAt: number }>()
const CACHE_TTL_MS = 10 * 60 * 1000

function getCached(key: string): RouteData | null {
  const entry = routeCache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    routeCache.delete(key)
    return null
  }
  return entry.data
}

function setCached(key: string, data: RouteData): void {
  routeCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS })
}

function cacheKey(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): string {
  return [
    lat1.toFixed(5),
    lng1.toFixed(5),
    lat2.toFixed(5),
    lng2.toFixed(5),
  ].join(',')
}

/** Great-circle distance (metres). */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6_371_000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)))
}

/** Public OSRM often 400s on very long / cross-ocean legs — skip those. */
const OSRM_MAX_STRAIGHT_METERS = 400_000

/**
 * Straight-line fallback when road routing is impossible (e.g. GPS in another
 * country than the job). Coordinates are GeoJSON [lng, lat].
 */
export function straightLineRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
): RouteData {
  const distanceMeters = haversineMeters(
    originLat,
    originLng,
    destLat,
    destLng,
  )
  // Rough driving-speed estimate only for UI (~50 km/h).
  const durationSeconds = Math.round((distanceMeters / 50_000) * 3600)
  return {
    coordinates: [
      [originLng, originLat],
      [destLng, destLat],
    ],
    distanceMeters,
    durationSeconds,
    steps: [],
    via: 'direct',
  }
}

async function fetchRouteOsrmBrowser(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  signal?: AbortSignal,
): Promise<RouteData> {
  const straight = haversineMeters(originLat, originLng, destLat, destLng)
  if (straight > OSRM_MAX_STRAIGHT_METERS) {
    return straightLineRoute(originLat, originLng, destLat, destLng)
  }

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${originLng},${originLat};${destLng},${destLat}` +
    `?overview=full&geometries=geojson&steps=true`

  const response = await fetch(url, { signal })
  if (!response.ok) {
    // 400 = no routable path (common when GPS ≠ job country)
    if (response.status === 400 || response.status === 404) {
      return straightLineRoute(originLat, originLng, destLat, destLng)
    }
    throw new Error(`OSRM returned ${response.status}`)
  }
  const json = await response.json()
  const route = json?.routes?.[0]
  const coordinates = route?.geometry?.coordinates
  if (!coordinates?.length) {
    return straightLineRoute(originLat, originLng, destLat, destLng)
  }

  const steps: NonNullable<RouteData['steps']> = []
  for (const leg of route.legs || []) {
    for (const step of leg.steps || []) {
      steps.push({
        instruction:
          step.maneuver?.instruction ||
          [step.maneuver?.type, step.maneuver?.modifier, step.name]
            .filter(Boolean)
            .join(' ') ||
          'Continue',
        name: step.name || null,
        distance: Number(step.distance || 0),
        duration: Number(step.duration || 0),
      })
    }
  }

  return {
    coordinates,
    distanceMeters: route.distance,
    durationSeconds: route.duration,
    steps: steps.slice(0, 40),
    via: null,
  }
}

/**
 * Fetches a real driving path between two points.
 * Uses backend proxy when available.
 */
export async function fetchRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  signal?: AbortSignal,
  _apiKey?: string,
  _baseUrl?: string,
): Promise<RouteData> {
  const key = cacheKey(originLat, originLng, destLat, destLng)
  const cached = getCached(key)
  if (cached) return cached

  try {
    const data = await apiPost('/api/routing/directions', {
      originLat,
      originLng,
      destLat,
      destLng,
    })
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError')
    }
    const route = data?.route as RouteData | undefined
    if (!route?.coordinates?.length) {
      throw new Error('Routing proxy returned empty route')
    }
    const result: RouteData = {
      coordinates: route.coordinates,
      distanceMeters: Number(route.distanceMeters),
      durationSeconds: Number(route.durationSeconds),
      steps: Array.isArray(route.steps) ? route.steps : [],
      via: route.via ?? null,
    }
    setCached(key, result)
    return result
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    // Proxy down or unroutable — OSRM browser fallback (or straight line)
    const result = await fetchRouteOsrmBrowser(
      originLat,
      originLng,
      destLat,
      destLng,
      signal,
    )
    setCached(key, result)
    return result
  }
}

