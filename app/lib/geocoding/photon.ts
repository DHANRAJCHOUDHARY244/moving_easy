/**
 * Photon geocoding API client — NZ-biased by default.
 *
 * @module lib/geocoding/photon
 */

import type {
  AddressSuggestion,
  PhotonFeature,
  PhotonResponse,
} from '@/types/address'
import { NZ_BBOX, NZ_BIAS } from '@/lib/maps/geo'

const PHOTON_BASE_URL =
  process.env.NEXT_PUBLIC_PHOTON_URL || 'https://photon.komoot.io/api/'
const DEFAULT_LIMIT = 5
const DEFAULT_BBOX = process.env.NEXT_PUBLIC_PHOTON_BBOX || NZ_BBOX

const cache = new Map<string, { data: AddressSuggestion[]; expiresAt: number }>()
const CACHE_TTL_MS = 5 * 60 * 1000

function getCached(query: string): AddressSuggestion[] | null {
  const entry = cache.get(query)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    cache.delete(query)
    return null
  }
  return entry.data
}

function setCached(query: string, data: AddressSuggestion[]): void {
  cache.set(query, { data, expiresAt: Date.now() + CACHE_TTL_MS })
}

function buildAddressString(props: PhotonFeature['properties']): string {
  const parts: string[] = []
  if (props.housenumber && props.street) {
    parts.push(`${props.housenumber} ${props.street}`)
  } else if (props.street) {
    parts.push(props.street)
  } else if (props.name) {
    parts.push(props.name)
  }
  if (props.city) parts.push(props.city)
  else if (props.district) parts.push(props.district)
  else if (props.county) parts.push(props.county)
  if (props.country) parts.push(props.country)
  return parts.join(', ') || 'Unknown address'
}

function featureToSuggestion(feature: PhotonFeature): AddressSuggestion {
  const { properties, geometry } = feature
  return {
    address: buildAddressString(properties),
    latitude: geometry.coordinates[1],
    longitude: geometry.coordinates[0],
    city: properties.city,
    state: properties.state,
    country: properties.country,
    postcode: properties.postcode,
  }
}

export type PhotonSearchOptions = {
  limit?: number
  /** Photon bbox minLon,minLat,maxLon,maxLat */
  bbox?: string | null
  /** Prefer results near this point. */
  bias?: { lat: number; lon: number } | null
  /** Prefer country code, e.g. "NZ". */
  countrycode?: string | null
}

/**
 * Search addresses via Photon with NZ bias by default.
 */
export async function searchPhoton(
  query: string,
  signal?: AbortSignal,
  limitOrOpts: number | PhotonSearchOptions = DEFAULT_LIMIT,
): Promise<AddressSuggestion[]> {
  const opts: PhotonSearchOptions =
    typeof limitOrOpts === 'number' ? { limit: limitOrOpts } : limitOrOpts || {}
  const limit = opts.limit ?? DEFAULT_LIMIT
  const bbox = opts.bbox === null ? null : opts.bbox || DEFAULT_BBOX
  const bias =
    opts.bias === null ? null : opts.bias || NZ_BIAS
  const countrycode =
    opts.countrycode === null
      ? null
      : opts.countrycode || process.env.NEXT_PUBLIC_PHOTON_COUNTRY || 'NZ'

  const cacheKey = `${query}|${limit}|${bbox}|${bias?.lat},${bias?.lon}|${countrycode}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  const url = new URL(PHOTON_BASE_URL)
  url.searchParams.set('q', query)
  url.searchParams.set('limit', String(limit))
  if (bbox) url.searchParams.set('bbox', bbox)
  if (bias) {
    url.searchParams.set('lat', String(bias.lat))
    url.searchParams.set('lon', String(bias.lon))
    url.searchParams.set('location_bias_scale', '0.2')
  }
  // Photon supports osm_tag filters; countrycode via lang isn't universal —
  // we post-filter to NZ when possible.
  let response: Response
  try {
    response = await fetch(url.toString(), { signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new Error(`Network error while searching addresses: ${String(err)}`)
  }

  if (!response.ok) {
    throw new Error(
      `Photon API returned ${response.status}: ${response.statusText}`,
    )
  }

  let body: PhotonResponse
  try {
    body = await response.json()
  } catch {
    throw new Error('Photon API returned invalid JSON')
  }

  if (!body || !Array.isArray(body.features)) {
    throw new Error('Photon API returned an unexpected response shape')
  }

  let suggestions = body.features.map(featureToSuggestion)
  if (countrycode) {
    const cc = countrycode.toUpperCase()
    const filtered = suggestions.filter((s) => {
      const c = String(s.country || '').toUpperCase()
      return (
        !c ||
        c === 'NEW ZEALAND' ||
        c === 'NZ' ||
        c.includes('ZEALAND') ||
        c === cc
      )
    })
    if (filtered.length) suggestions = filtered
  }

  setCached(cacheKey, suggestions)
  return suggestions
}
