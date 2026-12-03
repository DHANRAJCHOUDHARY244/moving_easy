'use client'

import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import { OSM_TILE_URL, OSM_ATTRIBUTION } from '@/lib/maps/leaflet'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

// Fix default marker icons under bundlers (browser only)
if (typeof window !== 'undefined') {
  const url = (mod) => (typeof mod === 'string' ? mod : mod?.src)
  // Must delete — assigning undefined shadows Icon._getIconUrl and crashes.
  delete L.Icon.Default.prototype._getIconUrl
  L.Icon.Default.mergeOptions({
    iconUrl: url(iconUrl),
    iconRetinaUrl: url(iconRetinaUrl),
    shadowUrl: url(shadowUrl),
  })
}

/**
 * Admin / ops clustered street map of job pickup points.
 */
export default function JobsClusterMap({
  jobs = [],
  height = '360px',
  linkPrefix = '/admin/jobs',
  className = '',
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)

  const markers = useMemo(
    () =>
      (jobs || [])
        .filter(
          (j) =>
            j?.pickup_lat != null &&
            j?.pickup_lng != null &&
            Number.isFinite(Number(j.pickup_lat)),
        )
        .map((j) => ({
          id: String(j.id),
          lat: Number(j.pickup_lat),
          lng: Number(j.pickup_lng),
          href: linkPrefix + '/' + encodeURIComponent(String(j.id)),
          type: String(j.type || 'Job').replace(/_/g, ' '),
          pickup: j.pickup_address || 'Pickup',
          delivery: j.delivery_address || 'Delivery',
          addressRedacted: j.address_redacted,
        })),
    [jobs, linkPrefix],
  )

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, {
      center: [-41.0, 174.0],
      zoom: 6,
      scrollWheelZoom: true,
    })
    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const cluster = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 52,
      spiderfyOnMaxZoom: true,
    })

    for (const m of markers) {
      const marker = L.marker([m.lat, m.lng])
      const popup = document.createElement('div')
      const title = document.createElement('strong')
      title.textContent = m.type
      popup.append(title)

      for (const label of ['Host: ' + m.pickup, 'Destination: ' + m.delivery]) {
        const line = document.createElement('div')
        line.textContent = label
        popup.append(line)
      }
      if (m.addressRedacted) {
        const note = document.createElement('div')
        note.textContent = 'Approximate location until quote accepted'
        popup.append(note)
      }

      const link = document.createElement('a')
      link.href = m.href
      link.textContent = 'Open job'
      popup.append(link)
      marker.bindPopup(popup)
      cluster.addLayer(marker)
    }

    map.addLayer(cluster)
    if (markers.length) {
      try {
        const b = cluster.getBounds()
        if (b.isValid()) map.fitBounds(b.pad(0.18))
      } catch {
        /* ignore */
      }
    }

    return () => {
      map.removeLayer(cluster)
    }
  }, [markers])

  if (!markers.length) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed border-teal-200 bg-teal-50/40 text-sm text-slate-400 ${className}`}
        style={{ height }}
      >
        No jobs with map coordinates on this page
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden rounded-xl ring-1 ring-teal-100 ${className}`}
      style={{ height }}
    />
  )
}
