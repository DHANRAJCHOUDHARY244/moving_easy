'use client'

import { useEffect, useState } from 'react'

const STORAGE_KEY = 'me_get_prices_wizard'

const initial = {
  step: 1,
  jobType: null,
  // Pickup
  pickupAddress: '',
  pickupLat: null,
  pickupLng: null,
  pickupCity: '',
  pickupState: '',
  pickupCountry: '',
  pickupPostcode: '',
  // Delivery
  deliveryAddress: '',
  deliveryLat: null,
  deliveryLng: null,
  deliveryCity: '',
  deliveryState: '',
  deliveryCountry: '',
  deliveryPostcode: '',
  // Date
  moveDateType: 'flexible',
  moveDateFrom: '',
  moveDateTo: '',
  // Details
  pickupFloor: 'Ground floor',
  itemLoading: 'Requires 1 person to load',
  deliveryFloor: 'Ground floor',
  itemUnloading: 'Requires 1 person to unload',
  items: [],
  photos: [],
  description: '',
}

function readStored() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    // Don't restore File/photo blobs — keep empty photos array
    return { ...initial, ...parsed, photos: [] }
  } catch {
    return null
  }
}

function writeStored(state) {
  try {
    const { photos: _photos, ...rest } = state
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rest))
  } catch {
    /* private mode / quota */
  }
}

export function useJobWizard() {
  const [state, setState] = useState(initial)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const saved = readStored()
    if (saved) setState(saved)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeStored(state)
  }, [state, hydrated])

  const update = (fields) => {
    setState((prev) => ({
      ...prev,
      ...fields,
    }))
  }

  const nextStep = () => {
    setState((prev) => ({
      ...prev,
      step: prev.step + 1,
    }))
  }

  const prevStep = () => {
    setState((prev) => ({
      ...prev,
      step: prev.step - 1,
    }))
  }

  const reset = () => {
    setState(initial)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }

  return {
    state,
    update,
    nextStep,
    prevStep,
    reset,
  }
}
