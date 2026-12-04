'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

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

function draftFromState(state) {
  // File objects cannot be serialized — keep everything else.
  const { photos: _photos, ...rest } = state
  return rest
}

function readDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      ...initial,
      ...parsed,
      photos: [],
      step: Math.min(Math.max(Number(parsed.step) || 1, 1), 4),
    }
  } catch {
    return null
  }
}

function writeDraft(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draftFromState(state)))
  } catch {
    // private mode / quota
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function useJobWizard() {
  const [state, setState] = useState(initial)
  const [hydrated, setHydrated] = useState(false)
  const [hasDraft, setHasDraft] = useState(false)
  const skipNextSave = useRef(false)

  useEffect(() => {
    const draft = readDraft()
    if (draft && (draft.jobType || draft.pickupAddress || draft.deliveryAddress || draft.step > 1)) {
      skipNextSave.current = true
      setState(draft)
      setHasDraft(true)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    if (skipNextSave.current) {
      skipNextSave.current = false
      return
    }
    writeDraft(state)
    setHasDraft(
      Boolean(
        state.jobType ||
          state.pickupAddress ||
          state.deliveryAddress ||
          state.step > 1 ||
          state.items?.length,
      ),
    )
  }, [state, hydrated])

  const update = useCallback((fields) => {
    setState((prev) => ({
      ...prev,
      ...fields,
    }))
  }, [])

  const nextStep = useCallback(() => {
    setState((prev) => ({
      ...prev,
      step: Math.min(prev.step + 1, 4),
    }))
  }, [])

  const prevStep = useCallback(() => {
    setState((prev) => ({
      ...prev,
      step: Math.max(prev.step - 1, 1),
    }))
  }, [])

  const reset = useCallback(() => {
    clearDraft()
    setHasDraft(false)
    skipNextSave.current = true
    setState(initial)
  }, [])

  const discardDraft = useCallback(() => {
    clearDraft()
    setHasDraft(false)
    skipNextSave.current = true
    setState(initial)
  }, [])

  return {
    state,
    update,
    nextStep,
    prevStep,
    reset,
    discardDraft,
    hydrated,
    hasDraft,
  }
}
