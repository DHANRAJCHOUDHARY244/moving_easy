'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { apiPost, ApiError } from '@/lib/api/client'

const JOB_TYPE_LABELS = {
  home_move: 'Home Move',
  office_move: 'Office Move',
  storage_move: 'Storage Move',
  furniture: 'Furniture',
  item: 'Parcel / Item',
  car: 'Car',
  motorcycle: 'Motorcycle',
  other_vehicle: 'Other Vehicle',
  boat: 'Boat',
  piano: 'Piano',
  pet: 'Pet Transport',
  junk: 'Junk Removal',
  other: 'Other',
}

function formatDate(d) {
  if (!d) return ''

  return new Date(d).toLocaleDateString('en-NZ', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function Step4Review({ wizard }) {
  const { state, prevStep, reset } = wizard

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const router = useRouter()

  const submit = async () => {
    if (loading) return
    try {
      setLoading(true)
      setError('')

      const photos = await Promise.all(
        state.photos.map(
          (file) =>
            new Promise((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = () => {
                const dataUrl = reader.result
                const base64 = dataUrl.split(',')[1]
                resolve({ base64, type: file.type })
              }
              reader.onerror = () => reject(reader.error)
              reader.readAsDataURL(file)
            }),
        ),
      )

      const payload = {
        jobType: state.jobType,
        pickupAddress: state.pickupAddress,
        pickupLat: state.pickupLat,
        pickupLng: state.pickupLng,
        pickupCity: state.pickupCity,
        pickupState: state.pickupState,
        pickupCountry: state.pickupCountry,
        pickupPostcode: state.pickupPostcode,
        deliveryAddress: state.deliveryAddress,
        deliveryLat: state.deliveryLat,
        deliveryLng: state.deliveryLng,
        deliveryCity: state.deliveryCity,
        deliveryState: state.deliveryState,
        deliveryCountry: state.deliveryCountry,
        deliveryPostcode: state.deliveryPostcode,
        moveDateType: state.moveDateType,
        moveDateFrom: state.moveDateFrom,
        moveDateTo: state.moveDateTo,
        pickupFloor: state.pickupFloor,
        deliveryFloor: state.deliveryFloor,
        itemLoading: state.itemLoading,
        itemUnloading: state.itemUnloading,
        description: state.description,
        items: state.items,
        photos,
      }

      let data
      try {
        data = await apiPost('/api/jobs/create', payload)
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          router.push('/login?redirect=/get-prices')
          return
        }
        setError(
          e instanceof ApiError
            ? e.data?.error || e.message
            : 'Something went wrong.',
        )
        setLoading(false)
        return
      }

      reset()
      toast.success('Request submitted — waiting for mover quotes')
      router.push(`/dashboard/jobs/${data.jobId}?new=true`)
    } catch {
      setError('Something went wrong. Try again.')
      setLoading(false)
    }
  }

  const moveDateDisplay = () => {
    switch (state.moveDateType) {
      case 'flexible':
        return 'Flexible'
      case 'asap':
        return 'ASAP'
      case 'specific':
        return formatDate(state.moveDateFrom) || 'Not set'
      case 'between':
        return `${formatDate(state.moveDateFrom) || '?'} — ${
          formatDate(state.moveDateTo) || '?'
        }`
      default:
        return 'Flexible'
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={prevStep}
        className="mb-6 flex items-center gap-1 text-sm font-medium text-gray-400 transition-colors hover:text-gray-700"
      >
        ← Back
      </button>

      <h2 className="mb-1 text-2xl font-bold text-gray-900">
        Review your request
      </h2>

      <p className="mb-8 text-sm text-gray-500">
        Confirm the details before submitting.
      </p>

      <div className="mb-6 overflow-hidden rounded-xl border border-gray-200">
        <div className="flex items-start justify-between border-b border-gray-100 px-4 py-3.5">
          <span className="text-sm text-gray-500">Job type</span>
          <span className="text-sm font-semibold text-gray-900">
            {JOB_TYPE_LABELS[state.jobType] ??
              state.jobType?.replace('_', ' ')}
          </span>
        </div>

        <div className="space-y-2 border-b border-gray-100 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700">
              A
            </span>
            <span className="text-sm font-medium text-gray-800">
              {state.pickupAddress}
            </span>
          </div>
          <div className="ml-2.5 h-4 w-px bg-gray-200" />
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-700">
              B
            </span>
            <span className="text-sm font-medium text-gray-800">
              {state.deliveryAddress}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5">
          <span className="text-sm text-gray-500">Move date</span>
          <span className="text-sm font-semibold text-gray-900">
            {moveDateDisplay()}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5">
          <span className="text-sm text-gray-500">Pickup details</span>
          <span className="text-right text-sm font-semibold text-gray-900">
            {state.pickupFloor} · {state.itemLoading}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5">
          <span className="text-sm text-gray-500">Delivery details</span>
          <span className="text-right text-sm font-semibold text-gray-900">
            {state.deliveryFloor} · {state.itemUnloading}
          </span>
        </div>

        <div className="border-b border-gray-100 px-4 py-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm text-gray-500">Items</span>
            <span className="text-sm font-semibold text-gray-900">
              {state.items.length > 0
                ? `${state.items.length} item(s)`
                : 'None added'}
            </span>
          </div>
          {state.items.length > 0 && (
            <div className="mt-1 space-y-1">
              {state.items.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-xs text-gray-500"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gray-100 text-[10px] font-medium text-gray-600">
                    {item.quantity}
                  </span>
                  {item.name}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-3.5">
          <span className="text-sm text-gray-500">Photos</span>
          <span className="text-sm font-semibold text-gray-900">
            {state.photos.length > 0
              ? `${state.photos.length} photo(s)`
              : 'None'}
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={loading}
        className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? 'Submitting…' : 'Submit & Get Quotes'}
      </button>

      <p className="mt-3 text-center text-xs text-gray-400">
        Free to submit — movers will send you their best prices.
      </p>
    </div>
  )
}
