'use client'

import { useState } from 'react'
import { useAcceptQuoteMutation } from '@/lib/api/hooks'
import { toast } from 'sonner'

export default function AcceptQuoteButton({
  quoteId,
  jobId,
  variant = 'default',
  priceLabel = null,
}) {
  const acceptQuote = useAcceptQuoteMutation()
  const [confirming, setConfirming] = useState(false)

  const accept = async () => {
    try {
      const data = await acceptQuote.mutateAsync({ quoteId, jobId })
      if (data?.error) {
        toast.error(data.error, { duration: 7000 })
        setConfirming(false)
        return
      }
      toast.success('Booking confirmed — your mover will be in touch')
      if (data.chatCreated === false) {
        toast.error(
          'Booking confirmed, but chat could not be created. Please try again later.',
        )
      }
      setConfirming(false)
    } catch (e) {
      toast.error(e.message || 'Could not accept quote', { duration: 7000 })
      setConfirming(false)
    }
  }

  const className =
    variant === 'primary'
      ? 'w-full bg-red-500 hover:bg-red-600 text-white text-base font-bold py-4 rounded-xl disabled:opacity-50 transition-colors'
      : 'bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg disabled:opacity-50 transition-colors'

  if (confirming) {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className={
          variant === 'primary'
            ? 'w-full space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3'
            : 'flex max-w-[14rem] flex-col gap-1.5'
        }
      >
        <p className="text-xs font-medium text-amber-950">
          Book this mover{priceLabel ? ` for ${priceLabel}` : ''}?
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={accept}
            disabled={acceptQuote.isPending}
            className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {acceptQuote.isPending ? 'Booking…' : 'Yes, book'}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={acceptQuote.isPending}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        setConfirming(true)
      }}
      disabled={acceptQuote.isPending}
      className={className}
    >
      {variant === 'primary' ? 'Accept' : 'Accept this quote'}
    </button>
  )
}
