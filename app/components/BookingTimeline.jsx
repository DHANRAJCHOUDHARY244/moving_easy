'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Truck, Package, Flag } from 'lucide-react'
import { apiPatch } from '@/lib/api/client'

const STEPS = [
  {
    key: 'confirmed',
    label: 'Booking confirmed',
    customerHint: 'Your mover is assigned and preparing for the move.',
    carrierHint: 'Customer accepted your quote. Coordinate the move day.',
    Icon: Flag,
  },
  {
    key: 'en_route',
    stage: 'en_route',
    label: 'En route to pickup',
    action: 'Mark en route',
    customerHint: 'Your mover is on the way to the pickup address.',
    carrierHint: 'Tap when you are driving to the pickup location.',
    Icon: Truck,
  },
  {
    key: 'picked_up',
    stage: 'picked_up',
    label: 'Items picked up',
    action: 'Mark picked up',
    customerHint: 'Items are loaded — heading to the delivery address.',
    carrierHint: 'Tap after the load is on the truck.',
    Icon: Package,
  },
  {
    key: 'completed',
    label: 'Move completed',
    customerHint: 'Confirm the move finished so you can leave a review.',
    carrierHint: 'Mark the job complete once delivery is done.',
    Icon: Check,
  },
]

function progressIndex(booking) {
  if (booking.status === 'completed') return 3
  const idx = STEPS.findIndex(
    (step) => step.stage && step.stage === booking.travel_stage,
  )
  return Math.max(idx, 0)
}

export default function BookingTimeline({ booking, role = 'customer' }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  if (!booking || booking.status === 'cancelled') return null

  const isCarrier = role === 'carrier'
  const progress = progressIndex(booking)
  const next = STEPS[progress + 1]
  const activeHint = STEPS[Math.min(progress, STEPS.length - 1)]

  async function advance() {
    if (!isCarrier || !next?.stage) return
    setPending(true)
    setError('')
    try {
      await apiPatch(
        '/api/bookings/' + encodeURIComponent(booking.id) + '/progress',
        { stage: next.stage },
      )
      router.refresh()
    } catch (err) {
      const msg =
        err?.data?.error?.message ||
        (typeof err?.data?.error === 'string' ? err.data.error : null) ||
        err?.message ||
        'Could not update progress'
      setError(msg)
      if (err.status === 409) router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <section
      className={`mt-4 rounded-xl border p-4 text-sm ${
        isCarrier
          ? 'border-teal-200 bg-teal-50/40'
          : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">
            {isCarrier ? 'Move progress (you update)' : 'Move progress'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {isCarrier
              ? 'Advance each step as the job progresses. The customer sees this live.'
              : 'Your mover updates these steps. You confirm completion at the end.'}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
            isCarrier
              ? 'bg-teal-700 text-white'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {isCarrier ? 'Carrier' : 'Customer'}
        </span>
      </div>

      <ol className="relative mt-4 space-y-0">
        {STEPS.map((step, index) => {
          const done = index < progress
          const current = index === progress && booking.status !== 'completed'
          const finished =
            booking.status === 'completed' && index === STEPS.length - 1
          const Icon = step.Icon
          const hint = isCarrier ? step.carrierHint : step.customerHint

          return (
            <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
              {index < STEPS.length - 1 ? (
                <span
                  aria-hidden
                  className={`absolute left-[15px] top-8 h-[calc(100%-1.25rem)] w-px ${
                    done || finished ? 'bg-teal-500' : 'bg-slate-200'
                  }`}
                />
              ) : null}
              <span
                className={`relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                  done || finished
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : current
                      ? 'border-teal-600 bg-white text-teal-700'
                      : 'border-slate-200 bg-white text-slate-400'
                }`}
              >
                {done || finished ? (
                  <Check size={14} strokeWidth={2.5} />
                ) : (
                  <Icon size={14} />
                )}
              </span>
              <div className="min-w-0 pt-1">
                <p
                  className={`text-sm ${
                    done || current || finished
                      ? 'font-semibold text-slate-900'
                      : 'font-medium text-slate-500'
                  }`}
                  aria-current={current ? 'step' : undefined}
                >
                  {step.label}
                  {current ? (
                    <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-teal-700">
                      Current
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  {hint}
                </p>
              </div>
            </li>
          )
        })}
      </ol>

      <p className="mt-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        {activeHint
          ? isCarrier
            ? activeHint.carrierHint
            : activeHint.customerHint
          : null}
      </p>

      {isCarrier && next?.action && booking.status === 'confirmed' ? (
        <button
          type="button"
          onClick={advance}
          disabled={pending}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 sm:w-auto"
        >
          {pending ? 'Updating…' : next.action}
        </button>
      ) : null}

      {isCarrier &&
      booking.status === 'confirmed' &&
      booking.travel_stage === 'picked_up' ? (
        <p className="mt-3 rounded-lg bg-teal-100/70 px-3 py-2 text-xs text-teal-900">
          Items are picked up. When delivery is finished, use{' '}
          <strong>Mark job complete</strong> below.
        </p>
      ) : null}

      {!isCarrier && booking.status === 'confirmed' ? (
        <p className="mt-3 text-xs text-slate-500">
          Only your mover can advance En route / Picked up. When the move is
          finished, use <strong>Mark job complete</strong> below.
        </p>
      ) : null}

      {error ? (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  )
}
