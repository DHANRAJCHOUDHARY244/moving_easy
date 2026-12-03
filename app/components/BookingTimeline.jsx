'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiPatch } from '@/lib/api/client'

const STEPS = [
  { label: 'Booking confirmed' },
  { label: 'En route to pickup', stage: 'en_route', action: 'Mark en route' },
  { label: 'Items picked up', stage: 'picked_up', action: 'Mark picked up' },
  { label: 'Move completed' },
]

export default function BookingTimeline({ booking, carrier = false }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  if (booking.status === 'cancelled') return null
  const progress = booking.status === 'completed' ? 3
    : Math.max(STEPS.findIndex(step => step.stage && step.stage === booking.travel_stage), 0)
  const next = STEPS[progress + 1]

  async function advance() {
    setPending(true)
    setError('')
    try {
      await apiPatch('/api/bookings/' + encodeURIComponent(booking.id) + '/progress', { stage: next.stage })
      router.refresh()
    } catch (err) {
      setError(err.message)
      if (err.status === 409) router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <h3 className="font-semibold text-slate-900">Booking timeline</h3>
      <ol className="mt-3 space-y-2">
        {STEPS.map((step, index) => (
          <li className={index <= progress ? 'font-medium text-teal-900' : 'text-slate-500'}
            key={step.label} aria-current={index === progress ? 'step' : undefined}>
            <span aria-hidden="true">{index < progress ? '? ' : '? '}</span>{step.label}
          </li>
        ))}
      </ol>
      {carrier && next?.action && (
        <button type="button" onClick={advance} disabled={pending}
          className="mt-3 rounded-lg border border-teal-800 px-3 py-2 font-semibold text-teal-900 disabled:opacity-50">
          {pending ? 'Updating?' : next.action}
        </button>
      )}
      {error && <p className="mt-2 text-red-700" role="alert">{error}</p>}
    </section>
  )
}
