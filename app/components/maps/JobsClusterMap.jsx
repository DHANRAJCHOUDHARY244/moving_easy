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
  // @ts-expect-error leaflet private
  delete L.Icon.Default.prototype._getIconUrl
  L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl })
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
          href: `${linkPrefix}/${j.id}`,
          popupHtml: `<strong class="capitalize">${String(j.type || 'Job').replace(/_/g, ' ')}</strong><br/><span>Host: ${
            j.pickup_address || 'Pickup'
          }</span><br/><span style="color:#64748b">Destination: ${
            j.delivery_address || 'Delivery'
          }</span>${
            j.address_redacted
              ? '<br/><span style="color:#b45309;font-size:11px">City-level until quote accepted</span>'
              : ''
          }`,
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
      marker.bindPopup(
        `${m.popupHtml}<p style="margin-top:8px"><a href="${m.href}" style="color:#0f766e;font-weight:600">Open job →</a></p>`,
      )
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
