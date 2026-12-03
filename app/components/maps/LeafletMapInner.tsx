/**
 * LeafletMapInner — The actual Leaflet renderer.
 *
 * This file is NEVER imported directly by server components.
 * It is only loaded via `next/dynamic` with `ssr: false` from `LeafletMap.tsx`.
 *
 * It imports Leaflet CSS and all browser-only `react-leaflet` components,
 * which would throw `window is not defined` if executed on the server.
 *
 * @module components/maps/LeafletMapInner
 * @internal — do not import directly; use `<LeafletMap />` instead
 */

'use client'

import { memo } from 'react'
import { MapContainer, TileLayer, ZoomControl } from 'react-leaflet'
import type { MapMarker as MapMarkerType, Location } from '@/types/maps'
import type { LatLng } from '@/types/maps'
import MapMarker from './MapMarker'
import PickupMarker from './PickupMarker'
import DeliveryMarker from './DeliveryMarker'
import RoutePolyline from './RoutePolyline'
import RouteSummary from './RouteSummary'
import MapBoundsUpdater from './MapBoundsUpdater'
import { useRoute } from '@/hooks/useRoute'
import { OSM_TILE_URL, OSM_ATTRIBUTION } from '@/lib/maps/leaflet'
import type { RouteData } from '@/types/routing'

// ---------------------------------------------------------------------------
// Leaflet CSS — must be imported in the browser
// ---------------------------------------------------------------------------

import 'leaflet/dist/leaflet.css'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface LeafletMapInnerProps {
  center: LatLng
  zoom: number
  markers: MapMarkerType[]
  pickup: Location | null
  delivery: Location | null
  showRoute: boolean
  showDistance: boolean
  showDuration: boolean
  showEndpointMarkers: boolean
  showZoomControl: boolean
  scrollWheelZoom: boolean
  interactive: boolean
  initialRoute?: RouteData | null
}

// ---------------------------------------------------------------------------
// Fix Leaflet default icon path issue
// ---------------------------------------------------------------------------

import L from 'leaflet'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIconRetina from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

function assetUrl(mod: string | { src: string }): string {
  return typeof mod === 'string' ? mod : mod.src
}

// Next/webpack breaks Leaflet's default icon path resolver. Delete the broken
// override (do NOT assign undefined — that shadows Icon._getIconUrl and throws
// "this._getIconUrl is not a function"), then point at bundled assets.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
  ._getIconUrl

L.Icon.Default.mergeOptions({
  iconUrl: assetUrl(markerIcon),
  iconRetinaUrl: assetUrl(markerIconRetina),
  shadowUrl: assetUrl(markerShadow),
})

// ---------------------------------------------------------------------------
// Inner component that uses the route hook
// ---------------------------------------------------------------------------

/**
 * Split into its own component so `useRoute` is only called when
 * `showRoute` is true. This avoids unnecessary hook initialisation
 * for maps that don't need routing.
 */
function MapWithRoute({
  pickup,
  delivery,
  showDistance,
  showDuration,
  initialRoute,
  children,
}: {
  pickup: Location | null
  delivery: Location | null
  showDistance: boolean
  showDuration: boolean
  initialRoute?: RouteData | null
  children: React.ReactNode
}) {
  const { route, loading, error } = useRoute(pickup, delivery, {
    initialRoute: initialRoute || null,
  })

  return (
    <>
      {children}

      {/* Actual road-following path only — never a straight line */}
      {route ? <RoutePolyline route={route} /> : null}

      {route ? (
        <div className="absolute bottom-3 left-3 z-[1000]">
          <RouteSummary
            route={route}
            showDistance={showDistance}
            showDuration={showDuration}
          />
        </div>
      ) : null}

      {loading && !route ? (
        <div className="absolute bottom-3 left-3 z-[1000] rounded-lg bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm ring-1 ring-slate-200">
          Loading road route…
        </div>
      ) : null}

      {!loading && error && !route ? (
        <div className="absolute bottom-3 left-3 z-[1000] max-w-[80%] rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 shadow-sm ring-1 ring-amber-100">
          Road route unavailable — check GPS is near the job area
        </div>
      ) : null}
    </>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

const LeafletMapInner = memo(function LeafletMapInner({
  center,
  zoom,
  markers,
  pickup,
  delivery,
  showRoute,
  showDistance,
  showDuration,
  showEndpointMarkers = true,
  showZoomControl,
  scrollWheelZoom,
  interactive,
  initialRoute = null,
}: LeafletMapInnerProps) {
  const mapChildren = (
    <>
      {/* OpenStreetMap tile layer */}
      <TileLayer
        attribution={OSM_ATTRIBUTION}
        url={OSM_TILE_URL}
      />

      {/* Conditional zoom control */}
      {showZoomControl ? <ZoomControl position="bottomright" /> : null}

      {/* Generic markers (backward-compatible `markers` prop) */}
      {markers.map((marker) => (
        <MapMarker key={marker.id} marker={marker} />
      ))}

      {/* Pickup / delivery pins — optional when live tracking supplies its own */}
      {showEndpointMarkers && pickup ? (
        <PickupMarker location={pickup} />
      ) : null}
      {showEndpointMarkers && delivery ? (
        <DeliveryMarker location={delivery} />
      ) : null}

      {/* Auto-fit bounds when locations change */}
      <MapBoundsUpdater pickup={pickup} delivery={delivery} />
    </>
  )

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      scrollWheelZoom={scrollWheelZoom}
      zoomControl={false}
      dragging={interactive}
      touchZoom={interactive}
      doubleClickZoom={interactive}
      keyboard={interactive}
      className="h-full w-full rounded-xl z-0"
    >
      {showRoute ? (
        <MapWithRoute
          pickup={pickup}
          delivery={delivery}
          showDistance={showDistance}
          showDuration={showDuration}
          initialRoute={initialRoute}
        >
          {mapChildren}
        </MapWithRoute>
      ) : (
        mapChildren
      )}
    </MapContainer>
  )
})

export default LeafletMapInner
