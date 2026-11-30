'use client'

import { useState } from 'react'

export default function ExpandableDescription({
  name,
  description,
  compact = false,
}) {
  const [expanded, setExpanded] = useState(false)

  if (compact) {
    return (
      <div>
        <p
          className={`text-sm leading-relaxed text-zinc-600 ${
            expanded ? '' : 'line-clamp-3'
          }`}
        >
          {description}
        </p>
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="mt-1.5 text-xs font-semibold text-teal-700 hover:underline"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4">
      <p className="mb-1.5 text-sm font-bold text-zinc-900">{name}</p>
      <p
        className={`text-sm leading-relaxed text-zinc-500 ${
          expanded ? '' : 'line-clamp-4'
        }`}
      >
        {description}
      </p>
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="mt-2 text-xs font-bold uppercase tracking-wide text-zinc-900 hover:underline"
      >
        {expanded ? 'Read less' : 'Read more'}
      </button>
    </div>
  )
}
