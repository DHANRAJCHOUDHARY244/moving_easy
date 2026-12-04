'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CheckCircle2, X } from 'lucide-react'

export default function JobSubmittedBanner({ quoteCount = 0 }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const isNew = searchParams.get('new') === 'true'
  const [visible, setVisible] = useState(isNew)

  useEffect(() => {
    setVisible(isNew)
  }, [isNew])

  if (!visible) return null

  const dismiss = () => {
    setVisible(false)
    const params = new URLSearchParams(searchParams.toString())
    params.delete('new')
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white shadow-sm">
      <div className="flex items-start gap-3 px-4 py-4 sm:px-5">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
          <CheckCircle2 size={18} strokeWidth={2.25} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-emerald-950">
            Request submitted — movers are reviewing it
          </p>
          <p className="mt-1 text-sm leading-relaxed text-emerald-900/80">
            {quoteCount > 0
              ? `You already have ${quoteCount} quote${quoteCount === 1 ? '' : 's'}. Compare them below and accept when ready.`
              : 'Quotes usually start arriving within a few hours. This page updates live when a mover responds — no need to refresh.'}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="rounded-lg p-1.5 text-emerald-700/70 transition hover:bg-emerald-100 hover:text-emerald-900"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
