'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/client'
import { LeafletMap } from '@/components/maps'

const UPDATE_INTERVAL_MS = 8_000
const FRESH_FOR_MS = 45_000
const MAX_TRANSIENT_ERRORS = 5

function storageKey(endpoint) {
  return `me:live-location:${endpoint}`
}

function LivePositionMap({ latitude, longitude, stale, label }) {
  const markers = useMemo(
    () => [
      {
        id: 'live',
        position: { lat: latitude, lng: longitude },
        popup: stale ? `${label} (last known)` : label,
      },
    ],
    [latitude, longitude, stale, label],
  )

  return (
    <div className="mt-3 h-56 overflow-hidden rounded-xl border border-slate-200">
      <LeafletMap
        center={{ lat: latitude, lng: longitude }}
        zoom={15}
        height="100%"
        markers={markers}
        showRoute={false}
        scrollWheelZoom={false}
      />
    </div>
  )
}

function CarrierLocation({ endpoint }) {
  const [sharing, setSharing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [selfPos, setSelfPos] = useState(null)
  const operation = useRef(null)
  const watchId = useRef(null)
  const errorCount = useRef(0)
  const mounted = useRef(true)

  const clearWatch = useCallback(() => {
    if (watchId.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current)
      watchId.current = null
    }
  }, [])

  const clearTimers = useCallback(() => {
    const current = operation.current
    if (!current) return
    if (current.timer) clearTimeout(current.timer)
    current.timer = null
  }, [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearWatch()
      clearTimers()
      // Keep Redis + sessionStorage so remount can resume; only Stop deletes.
      operation.current = null
    }
  }, [clearWatch, clearTimers])

  async function publishPosition(current, coords) {
    if (operation.current !== current || !current.sessionId) return
    const { latitude, longitude, accuracy } = coords
    await apiPatch(endpoint, {
      sessionId: current.sessionId,
      latitude,
      longitude,
      accuracy: accuracy ?? 0,
    })
    if (operation.current !== current) return
    errorCount.current = 0
    if (!mounted.current) return
    setSharing(true)
    setSelfPos({
      latitude,
      longitude,
      accuracy,
      updatedAt: new Date().toISOString(),
    })
    setMessage('')
  }

  function scheduleNext(current) {
    if (operation.current !== current) return
    current.timer = setTimeout(async () => {
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            maximumAge: 8_000,
            timeout: 12_000,
          })
        })
        await publishPosition(current, pos.coords)
        scheduleNext(current)
      } catch (error) {
        errorCount.current += 1
        if (errorCount.current >= MAX_TRANSIENT_ERRORS) {
          await stop(
            current,
            error?.message ||
              'Location updates stopped after repeated GPS errors.',
          )
          return
        }
        if (mounted.current) setMessage('GPS hiccup — retrying…')
        scheduleNext(current)
      }
    }, UPDATE_INTERVAL_MS)
  }

  function beginWatch(current) {
    clearWatch()
    if (!navigator.geolocation) return
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        void publishPosition(current, pos.coords).catch(() => {})
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    )
  }

  async function resumeOrStart(existingSessionId) {
    if (operation.current) return
    if (!navigator.geolocation) {
      setMessage('Location sharing needs a browser with GPS access.')
      return
    }

    const current = {
      timer: null,
      sessionId: existingSessionId || null,
    }
    operation.current = current
    errorCount.current = 0
    setBusy(true)
    setMessage(existingSessionId ? 'Resuming location sharing…' : '')

    try {
      const first = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          maximumAge: 5_000,
          timeout: 15_000,
        })
      })
      if (operation.current !== current) return

      if (!current.sessionId) {
        const { sessionId } = await apiPost(endpoint, {})
        current.sessionId = sessionId
      }
      if (operation.current !== current) return

      try {
        sessionStorage.setItem(storageKey(endpoint), current.sessionId)
      } catch {
        /* ignore quota / private mode */
      }

      await publishPosition(current, first.coords)
      beginWatch(current)
      scheduleNext(current)
    } catch (error) {
      // Stale session from storage — clear and let user start fresh.
      if (existingSessionId && error?.status === 409) {
        try {
          sessionStorage.removeItem(storageKey(endpoint))
        } catch {
          /* ignore */
        }
        operation.current = null
        setBusy(false)
        setSharing(false)
        setMessage('Previous sharing session expired. Start sharing again.')
        return
      }
      await stop(current, error?.message || 'Could not share your location.')
    } finally {
      if (operation.current === current && mounted.current) setBusy(false)
    }
  }

  async function stop(current, reason = '') {
    if (!current || operation.current !== current) return
    clearWatch()
    clearTimers()
    if (mounted.current) {
      setSharing(false)
      setBusy(true)
      setMessage(reason)
    }
    try {
      if (current.sessionId) {
        await apiDelete(endpoint, { sessionId: current.sessionId })
      }
    } catch {
      if (mounted.current) {
        setMessage('Stopped. Last position will expire shortly if not cleared.')
      }
    } finally {
      try {
        sessionStorage.removeItem(storageKey(endpoint))
      } catch {
        /* ignore */
      }
      if (operation.current === current) {
        operation.current = null
        if (mounted.current) {
          setSelfPos(null)
          setBusy(false)
        }
      }
    }
  }

  // Resume after remount / soft refresh if a session was saved.
  useEffect(() => {
    let saved = null
    try {
      saved = sessionStorage.getItem(storageKey(endpoint))
    } catch {
      saved = null
    }
    if (saved) void resumeOrStart(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount/endpoint only
  }, [endpoint])

  useEffect(() => {
    function onVisible() {
      const current = operation.current
      if (document.visibilityState !== 'visible' || !current?.sessionId) return
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void publishPosition(current, pos.coords).catch(() => {})
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 },
      )
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [endpoint])

  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <h3 className="font-semibold text-slate-900">Share live location</h3>
      <p className="mt-1">
        Share your position with this booking&apos;s customer. Keep this page
        open while sharing; use Stop when you&apos;re done.
      </p>
      <button
        type="button"
        disabled={busy}
        className="mt-3 rounded-lg bg-teal-800 px-3 py-2 font-semibold text-white disabled:opacity-50"
        onClick={() =>
          sharing ? stop(operation.current) : resumeOrStart(null)
        }
      >
        {busy ? 'Please wait…' : sharing ? 'Stop sharing' : 'Start sharing'}
      </button>
      <div className="mt-2" role="status">
        {message || (sharing ? 'Location sharing is on.' : '')}
      </div>
      {selfPos && (
        <LivePositionMap
          latitude={selfPos.latitude}
          longitude={selfPos.longitude}
          stale={false}
          label="Your position"
        />
      )}
    </section>
  )
}

function CustomerLocation({ endpoint }) {
  const [location, setLocation] = useState(null)
  const [eta, setEta] = useState(null)
  const [message, setMessage] = useState('Checking for a location update…')

  useEffect(() => {
    let cancelled = false
    let timer

    async function refresh() {
      try {
        const { location: latest, eta: estimate } = await apiGet(endpoint)
        if (cancelled) return
        setLocation(
          latest
            ? {
                ...latest,
                stale: Date.now() - Date.parse(latest.updatedAt) > FRESH_FOR_MS,
              }
            : null,
        )
        setEta(estimate?.latestAt > Date.now() ? estimate : null)
        setMessage('')
      } catch (error) {
        if (cancelled) return
        if (error.status === 404) {
          setLocation(null)
          setEta(null)
          setMessage('Location sharing is unavailable for this booking.')
          return
        }
        setMessage('Could not refresh the location. Retrying…')
      }
      if (!cancelled) timer = setTimeout(refresh, UPDATE_INTERVAL_MS)
    }

    function onVisible() {
      if (document.visibilityState === 'visible') refresh()
    }

    refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [endpoint])

  const stale = location?.stale

  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <h3 className="font-semibold text-slate-900">Carrier location</h3>
      <p className="mt-1" role="status">
        {message ||
          (location
            ? `${stale ? 'Last known position at ' : 'Updated at '}${new Date(
                location.updatedAt,
              ).toLocaleTimeString()} · accuracy about ${Math.round(
                location.accuracy || 0,
              )} m`
            : 'The carrier is not sharing a location right now.')}
      </p>
      {eta && !stale && (
        <div className="mt-3 rounded-lg bg-teal-50 p-3 text-teal-950">
          <p className="font-semibold">
            Estimated {eta.stop === 'pickup' ? 'pickup' : 'delivery'} arrival
          </p>
          <p>
            {[eta.earliestAt, eta.latestAt]
              .map((time) =>
                new Date(time).toLocaleTimeString('en-NZ', {
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZone: 'Pacific/Auckland',
                }),
              )
              .join(' – ')}{' '}
            NZ time
          </p>
          <p className="mt-1 text-xs">
            Road estimate. Traffic and loading may change the arrival time.
          </p>
          {eta.delayMinutes > 0 && (
            <p role="status" className="mt-2 font-semibold text-amber-900">
              Arrival is estimated to be about {eta.delayMinutes} minutes later
              than the first estimate for this leg.
            </p>
          )}
        </div>
      )}
      {location && (
        <LivePositionMap
          latitude={location.latitude}
          longitude={location.longitude}
          stale={!!stale}
          label={stale ? 'Last known carrier position' : 'Live carrier position'}
        />
      )}
    </section>
  )
}

export default function BookingLocation({ bookingId, role }) {
  const endpoint =
    '/api/bookings/' + encodeURIComponent(bookingId) + '/location'
  return role === 'carrier' ? (
    <CarrierLocation key={endpoint} endpoint={endpoint} />
  ) : (
    <CustomerLocation key={endpoint} endpoint={endpoint} />
  )
}
