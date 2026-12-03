/**
 * Green pickup pin with optional access notes in the popup.
 */

'use client'

import { memo, useMemo } from 'react'
import { Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import type { Location } from '@/types/maps'
import { isValidLatLng } from '@/types/maps'

interface PickupMarkerProps {
  location: Location
}

function createPickupIcon(): L.DivIcon {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
      <path d="M16 0C7.164 0 0 7.164 0 16c0 12 16 26 16 26s16-14 16-26C32 7.164 24.836 0 16 0z"
            fill="#16a34a" stroke="#15803d" stroke-width="1.5"/>
      <circle cx="16" cy="15" r="6" fill="white"/>
      <text x="16" y="19" text-anchor="middle" fill="#16a34a" font-size="10" font-weight="bold">A</text>
    </svg>`

  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -42],
  })
}

let _pickupIcon: L.DivIcon | null = null
function getPickupIcon(): L.DivIcon {
  if (!_pickupIcon) _pickupIcon = createPickupIcon()
  return _pickupIcon
}

const PickupMarker = memo(function PickupMarker({ location }: PickupMarkerProps) {
  const icon = useMemo(() => getPickupIcon(), [])

  if (!isValidLatLng({ lat: location.latitude, lng: location.longitude })) {
    return null
  }

  return (
    <Marker position={[location.latitude, location.longitude]} icon={icon}>
      <Popup>
        <div className="min-w-[160px] text-sm leading-relaxed">
          <p className="font-semibold text-emerald-800">Pickup</p>
          <p className="mt-0.5 text-slate-800">{location.address}</p>
          {location.floor ? (
            <p className="mt-1 text-xs text-slate-600">Floor: {location.floor}</p>
          ) : null}
          {location.accessNote ? (
            <p className="mt-0.5 text-xs text-slate-600">
              Access: {location.accessNote}
            </p>
          ) : null}
          {location.note ? (
            <p className="mt-0.5 text-xs text-slate-500">{location.note}</p>
          ) : null}
        </div>
      </Popup>
    </Marker>
  )
})

export default PickupMarker
