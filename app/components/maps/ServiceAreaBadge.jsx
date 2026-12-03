'use client'

import { MapPin, MapPinOff } from 'lucide-react'

export default function ServiceAreaBadge({ inside, unknown = false }) {
  if (unknown) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
        <MapPin size={10} />
        Area unset
      </span>
    )
  }
  if (inside) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
        <MapPin size={10} />
        In your area
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 ring-1 ring-amber-200">
      <MapPinOff size={10} />
      Outside area
    </span>
  )
}
