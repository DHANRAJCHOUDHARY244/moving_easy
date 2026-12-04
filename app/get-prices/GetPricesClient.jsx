'use client'

import { useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useJobWizard } from '@/hooks/useJobWizard'
import Step1JobType from './steps/Step1JobType'
import Step2Addresses from './steps/Step2Addresses'
import Step3Items from './steps/Step3Items'
import Step4Review from './steps/Step4Review'

const STEP_LABELS = ['Job type', 'Location', 'Details', 'Review']
const steps = [Step1JobType, Step2Addresses, Step3Items, Step4Review]

function GetPricesInner() {
  const wizard = useJobWizard()
  const searchParams = useSearchParams()
  const CurrentStep = steps[wizard.state.step - 1]

  useEffect(() => {
    if (!wizard.hydrated) return
    const type = searchParams.get('type')
    if (!type) return
    // URL from hero wins over any restored wizard draft
    wizard.update({ jobType: type, step: Math.max(wizard.state.step, 2) })
    try {
      localStorage.setItem('me_hero_job_type', type)
    } catch {
      /* private mode */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply URL type once after hydrate
  }, [searchParams, wizard.hydrated])

  if (!wizard.hydrated) {
    return (
      <main className="mx-auto max-w-xl px-4 pb-16 pt-8">
        <div className="mb-10 h-1 animate-pulse rounded-full bg-gray-200" />
        <div className="space-y-3">
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-gray-100" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-gray-100" />
          <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl bg-gray-100"
              />
            ))}
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-xl px-4 pb-16 pt-8">
      {wizard.hasDraft && wizard.state.step > 1 && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <p>
            <span className="font-semibold">Draft restored</span>
            <span className="text-sky-800/80">
              {' '}
              — continue where you left off.
            </span>
          </p>
          <button
            type="button"
            onClick={wizard.discardDraft}
            className="shrink-0 font-semibold text-sky-700 underline-offset-2 hover:underline"
          >
            Start over
          </button>
        </div>
      )}

      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-700">
          {STEP_LABELS[wizard.state.step - 1]}
        </span>
        <span className="text-sm text-gray-400">
          {wizard.state.step} / {steps.length}
        </span>
      </div>

      <div className="mb-10 flex gap-1.5">
        {steps.map((_, index) => (
          <div
            key={index}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              index < wizard.state.step ? 'bg-blue-600' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>

      <CurrentStep wizard={wizard} />
    </main>
  )
}

export default function GetPricesClient() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-xl px-4 pb-16 pt-8">
          <div className="mb-10 h-1 animate-pulse rounded-full bg-gray-200" />
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-gray-100" />
        </main>
      }
    >
      <GetPricesInner />
    </Suspense>
  )
}
