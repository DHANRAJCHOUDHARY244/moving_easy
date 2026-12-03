import type { RouteData } from '@/types/routing'

/** Build RouteData from a persisted job document (safe for server components). */
export function routeFromJob(job: {
  route_geometry?: [number, number][] | null
  route_distance_m?: number | null
  route_duration_s?: number | null
  route_steps?: RouteData['steps']
  route_via?: string | null
} | null | undefined): RouteData | null {
  if (!job?.route_geometry || job.route_geometry.length < 2) return null
  if (!Number.isFinite(Number(job.route_distance_m))) return null
  return {
    coordinates: job.route_geometry as [number, number][],
    distanceMeters: Number(job.route_distance_m),
    durationSeconds: Number(job.route_duration_s || 0),
    steps: Array.isArray(job.route_steps) ? job.route_steps : [],
    via: job.route_via ?? null,
  }
}
