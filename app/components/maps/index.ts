/**
 * Barrel export for the maps component system.
 *
 * Only SSR-safe entry points live here. Marker / polyline internals import
 * `react-leaflet` and must stay behind `LeafletMap`’s `dynamic(..., { ssr: false })`.
 *
 * ```tsx
 * import { LeafletMap } from '@/components/maps'
 * import type { Location, MapMarker } from '@/types/maps'
 * ```
 *
 * @module components/maps
 */

export { default as LeafletMap } from './LeafletMap'
