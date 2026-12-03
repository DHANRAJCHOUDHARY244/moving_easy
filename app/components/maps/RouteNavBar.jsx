'use client'

import { ExternalLink, Navigation, MapPinned } from 'lucide-react'
import { formatDistance, formatDuration } from '@/types/routing'

function mapsUrls({ pickupLat, pickupLng, deliveryLat, deliveryLng, pickupAddress, deliveryAddress }) {
  const oLat = Number(pickupLat)
  const oLng = Number(pickupLng)
  const dLat = Number(deliveryLat)
  const dLng = Number(deliveryLng)
  const origin = `${oLat},${oLng}`
  const dest = `${dLat},${dLng}`
  const originLabel = encodeURIComponent(pickupAddress || origin)
  const destLabel = encodeURIComponent(deliveryAddress || dest)

  return {
    google: `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`,
    apple: `https://maps.apple.com/?saddr=${originLabel}&daddr=${destLabel}&dirflg=d`,
  }
}

/**
 * Turn summary + “Open in Maps” deep links for a pickup→delivery route.
 */
export default function RouteNavBar({
  route,
  pickupLat,
  pickupLng,
  deliveryLat,
  deliveryLng,
  pickupAddress,
  deliveryAddress,
  className = '',
}) {
  if (!route?.coordinates?.length) return null

  const links = mapsUrls({
    pickupLat,
    pickupLng,
    deliveryLat,
    deliveryLng,
    pickupAddress,
    deliveryAddress,
  })

  const steps = Array.isArray(route.steps) ? route.steps : []
  const preview = steps
    .filter((s) => s.instruction && !/arrive|depart/i.test(s.instruction))
    .slice(0, 3)

  return (
    <div
      className={`rounded-xl border border-teal-100 bg-gradient-to-r from-teal-50/80 to-white p-3 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-800">
            <Navigation size={12} />
            Drive summary
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {formatDistance(route.distanceMeters)}
            <span className="mx-1.5 text-slate-300">·</span>
            {formatDuration(route.durationSeconds)}
            {route.via ? (
              <>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="font-medium text-slate-600">via {route.via}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <a
            href={links.google}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-500"
          >
            <ExternalLink size={11} />
            Google Maps
          </a>
          <a
            href={links.apple}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            <MapPinned size={11} />
            Apple Maps
          </a>
        </div>
      </div>

      {preview.length ? (
        <ol className="mt-2 space-y-1 border-t border-teal-100/80 pt-2">
          {preview.map((s, i) => (
            <li
              key={`${i}-${s.instruction}`}
              className="flex gap-2 text-[11px] leading-snug text-slate-600"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[9px] font-bold text-teal-800">
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="font-medium text-slate-800">{s.instruction}</span>
                {s.distance > 0 ? (
                  <span className="text-slate-400">
                    {' '}
                    · {formatDistance(s.distance)}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
          {steps.length > preview.length ? (
            <li className="pl-6 text-[10px] text-slate-400">
              +{steps.length - preview.length} more turns in Maps
            </li>
          ) : null}
        </ol>
      ) : null}
    </div>
  )
}
