/**
 * Lightweight geo helpers for service-area checks and NZ defaults.
 */

/** NZ bounding box: minLon,minLat,maxLon,maxLat (Photon bbox format). */
export const NZ_BBOX = '166.0,-47.5,179.0,-34.0'

/** Approx NZ centre for location bias. */
export const NZ_BIAS = { lat: -41.0, lon: 174.0 }

export type LngLat = [number, number]

/** Ray-casting point-in-polygon. Ring is [[lng,lat],...]. */
export function pointInRing(point: LngLat, ring: LngLat[]): boolean {
  if (!ring || ring.length < 3) return false
  const [x, y] = point
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]![0]
    const yi = ring[i]![1]
    const xj = ring[j]![0]
    const yj = ring[j]![1]
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0) + xi
    if (intersect) inside = !inside
  }
  return inside
}

/**
 * GeoJSON Polygon / MultiPolygon / Feature / FeatureCollection support.
 * Returns true if point is inside any polygon.
 */
export function pointInGeoJSON(
  lng: number,
  lat: number,
  geo: unknown,
): boolean {
  if (!geo || typeof geo !== 'object') return false
  const g = geo as {
    type?: string
    coordinates?: unknown
    geometry?: unknown
    features?: unknown[]
  }

  if (g.type === 'Feature') {
    return pointInGeoJSON(lng, lat, g.geometry)
  }
  if (g.type === 'FeatureCollection' && Array.isArray(g.features)) {
    return g.features.some((f) => pointInGeoJSON(lng, lat, f))
  }
  if (g.type === 'Polygon' && Array.isArray(g.coordinates)) {
    const rings = g.coordinates as LngLat[][]
    const outer = rings[0]
    if (!outer || !pointInRing([lng, lat], outer)) return false
    // Holes
    for (let i = 1; i < rings.length; i++) {
      if (pointInRing([lng, lat], rings[i]!)) return false
    }
    return true
  }
  if (g.type === 'MultiPolygon' && Array.isArray(g.coordinates)) {
    return (g.coordinates as LngLat[][][]).some((poly) =>
      pointInGeoJSON(lng, lat, { type: 'Polygon', coordinates: poly }),
    )
  }
  // leaflet-draw sometimes stores a FeatureGroup-like blob with features
  if (Array.isArray((g as { features?: unknown[] }).features)) {
    return ((g as { features: unknown[] }).features).some((f) =>
      pointInGeoJSON(lng, lat, f),
    )
  }
  return false
}

/** Flag when driving km differs from haversine quote km by more than threshold. */
export function routeMismatch(params: {
  routeDistanceM?: number | null
  haversineKm?: number | null
  /** Relative threshold, default 25%. */
  threshold?: number
}): { mismatched: boolean; routeKm: number | null; approxKm: number | null; deltaPct: number | null } {
  const routeKm =
    params.routeDistanceM != null && Number.isFinite(Number(params.routeDistanceM))
      ? Number(params.routeDistanceM) / 1000
      : null
  const approxKm =
    params.haversineKm != null && Number.isFinite(Number(params.haversineKm))
      ? Number(params.haversineKm)
      : null
  if (routeKm == null || approxKm == null || approxKm <= 0) {
    return { mismatched: false, routeKm, approxKm, deltaPct: null }
  }
  const deltaPct = Math.abs(routeKm - approxKm) / approxKm
  const threshold = params.threshold ?? 0.25
  return {
    mismatched: deltaPct >= threshold,
    routeKm,
    approxKm,
    deltaPct,
  }
}
