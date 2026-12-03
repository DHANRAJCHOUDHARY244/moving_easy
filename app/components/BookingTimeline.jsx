'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Truck, Package, Flag, Eye, Wrench } from 'lucide-react'
import { apiPatch } from '@/lib/api/client'

const STEPS = [
  {
    key: 'confirmed',
    label: 'Confirmed',
    customerLabel: 'Mover assigned',
    carrierLabel: 'Job booked',
    action: null,
    customerHint: 'Your mover is preparing for the move.',
    carrierHint: 'Coordinate timing with the customer.',
    Icon: Flag,
  },
  {
    key: 'en_route',
    stage: 'en_route',
    label: 'En route',
    customerLabel: 'On the way to you',
    carrierLabel: 'En route to pickup',
    action: 'Mark en route',
    customerHint: 'Your mover is driving to the pickup address.',
    carrierHint: 'Tap when you leave for pickup.',
    Icon: Truck,
  },
  {
    key: 'picked_up',
    stage: 'picked_up',
    label: 'Picked up',
    customerLabel: 'Items loaded',
    carrierLabel: 'Load on truck',
    action: 'Mark picked up',
    customerHint: 'Goods are loaded and heading to delivery.',
    carrierHint: 'Tap after everything is on the truck.',
    Icon: Package,
  },
  {
    key: 'completed',
    label: 'Completed',
    customerLabel: 'Delivered',
    carrierLabel: 'Job complete',
    action: null,
    customerHint: 'Leave a review when you are happy with the move.',
    carrierHint: 'Use Mark job complete after delivery.',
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
  const currentStep = STEPS[Math.min(progress, STEPS.length - 1)]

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

  if (!isCarrier) {
    return (
      <section className="mt-4 rounded-2xl border border-sky-200 bg-gradient-to-b from-sky-50 to-white p-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700">
              <Eye size={12} />
              Live status
            </p>
            <h3 className="mt-1 text-base font-semibold text-slate-900">
              Follow your move
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Read-only — your mover updates these steps.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-sky-600 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
            Customer
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((step, index) => {
            const done = index < progress
            const current =
              index === progress && booking.status !== 'completed'
            const finished =
              booking.status === 'completed' && index === STEPS.length - 1
            const Icon = step.Icon
            return (
              <div
                key={step.key}
                className={`rounded-xl border px-2.5 py-3 text-center ${
                  done || finished
                    ? 'border-sky-300 bg-sky-100/80'
                    : current
                      ? 'border-sky-500 bg-white shadow-sm ring-1 ring-sky-200'
                      : 'border-slate-100 bg-slate-50/80'
                }`}
              >
                <span
                  className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full ${
                    done || finished
                      ? 'bg-sky-600 text-white'
                      : current
                        ? 'bg-sky-100 text-sky-700'
                        : 'bg-white text-slate-400'
                  }`}
                >
                  {done || finished ? (
                    <Check size={14} strokeWidth={2.5} />
                  ) : (
                    <Icon size={14} />
                  )}
                </span>
                <p
                  className={`mt-2 text-[11px] font-semibold leading-tight ${
                    done || current || finished
                      ? 'text-slate-900'
                      : 'text-slate-400'
                  }`}
                >
                  {step.customerLabel}
                </p>
              </div>
            )
          })}
        </div>

        <p className="mt-3 rounded-xl bg-sky-100/60 px-3 py-2 text-xs text-sky-950">
          <strong className="font-semibold">Now: </strong>
          {currentStep?.customerHint}
        </p>
      </section>
    )
  }

  return (
    <section className="mt-4 rounded-2xl border border-teal-300 bg-teal-50/50 p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-teal-800">
            <Wrench size={12} />
            Your checklist
          </p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">
            Update move progress
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            The customer sees these steps live — tap to advance.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-teal-800 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
          Carrier
        </span>
      </div>

      <ol className="relative mt-4 space-y-0">
        {STEPS.map((step, index) => {
          const done = index < progress
          const current =
            index === progress && booking.status !== 'completed'
          const finished =
            booking.status === 'completed' && index === STEPS.length - 1
          const Icon = step.Icon

          return (
            <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
              {index < STEPS.length - 1 ? (
                <span
                  aria-hidden
                  className={`absolute left-[15px] top-8 h-[calc(100%-1.25rem)] w-px ${
                    done || finished ? 'bg-teal-500' : 'bg-teal-200'
                  }`}
                />
              ) : null}
              <span
                className={`relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                  done || finished
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : current
                      ? 'border-teal-700 bg-white text-teal-800'
                      : 'border-teal-200 bg-white text-teal-300'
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
                  {step.carrierLabel}
                  {current ? (
                    <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-teal-800">
                      Do this
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {step.carrierHint}
                </p>
              </div>
            </li>
          )
        })}
      </ol>

      {next?.action && booking.status === 'confirmed' ? (
        <button
          type="button"
          onClick={advance}
          disabled={pending}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50"
        >
          {pending ? 'Updating…' : next.action}
        </button>
      ) : null}

      {booking.status === 'confirmed' &&
      booking.travel_stage === 'picked_up' ? (
        <p className="mt-3 rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs text-teal-950">
          Load is on the truck. After delivery, use{' '}
          <strong>Mark job complete</strong> below.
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
