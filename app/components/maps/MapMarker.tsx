/**
 * `<MapMarker />` — Renders a single marker on a Leaflet map.
 *
 * Must be rendered as a child of `<MapContainer />` (from `react-leaflet`).
 * Supports optional popup text via the `popup` prop.
 *
 * @module components/maps/MapMarker
 */

'use client'

import { memo, useMemo } from 'react'
import { Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import type { MapMarker as MapMarkerType } from '@/types/maps'
import { isValidLatLng } from '@/types/maps'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIconRetina from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

function assetUrl(mod: string | { src: string }): string {
  return typeof mod === 'string' ? mod : mod.src
}

let _defaultIcon: L.Icon | null = null
function getDefaultIcon(): L.Icon {
  if (!_defaultIcon) {
    _defaultIcon = L.icon({
      iconUrl: assetUrl(markerIcon),
      iconRetinaUrl: assetUrl(markerIconRetina),
      shadowUrl: assetUrl(markerShadow),
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    })
  }
  return _defaultIcon
}

/** Props for the MapMarker component. */
interface MapMarkerProps {
  /** Marker data (position, id, optional popup). */
  marker: MapMarkerType
}

/**
 * Renders a Leaflet marker at the given position.
 *
 * If the marker's coordinates are invalid the component gracefully renders
 * nothing (no crash, no console noise — just `null`).
 */
const MapMarkerComponent = memo(function MapMarker({ marker }: MapMarkerProps) {
  const icon = useMemo(() => getDefaultIcon(), [])

  if (!isValidLatLng(marker.position)) return null

  return (
    <Marker
      position={[marker.position.lat, marker.position.lng]}
      icon={icon}
    >
      {marker.popup ? (
        <Popup>
          <span className="text-sm text-gray-800">{marker.popup}</span>
        </Popup>
      ) : null}
    </Marker>
  )
})

export default MapMarkerComponent
