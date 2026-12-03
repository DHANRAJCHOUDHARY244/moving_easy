'use client'

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/client'
import { LeafletMap } from '@/components/maps'
import { formatDuration } from '@/types/routing'

const UPDATE_INTERVAL_MS = 5_000
const FRESH_FOR_MS = 20_000
const MAX_TRANSIENT_ERRORS = 5

const PROXIMITY_LABELS = {
  en_route: 'En route',
  approaching: 'Approaching',
  nearby: 'Nearby',
  arrived: 'Arrived',
}

function formatKmPrecise(meters) {
  if (meters == null || !Number.isFinite(meters)) return null
  if (meters >= 1000) {
    const km = meters / 1000
    return `${km >= 10 ? km.toFixed(0) : km.toFixed(1)} km`
  }
  return `${Math.round(meters)} m`
}

function ProximityPanel({ proximity, eta, role = 'customer', stale = false }) {
  if (!proximity || stale) return null

  const stopLabel = proximity.stop === 'delivery' ? 'delivery' : 'pickup'
  const status = proximity.status || 'en_route'
  const arrived = !!proximity.arrived || status === 'arrived'
  const distanceLabel = formatKmPrecise(proximity.distanceMeters)
  const etaLabel = formatSeconds(proximity.durationSeconds ?? eta?.durationSeconds)
  const progress = Math.max(0, Math.min(100, Number(proximity.progressPercent) || 0))
  const isCarrier = role === 'carrier'

  const shell = isCarrier
    ? 'border-teal-700 bg-teal-900/80 text-teal-50'
    : 'border-sky-200 bg-white text-sky-950'
  const barTrack = isCarrier ? 'bg-teal-950' : 'bg-sky-100'
  const barFill = arrived
    ? 'bg-emerald-500'
    : isCarrier
      ? 'bg-amber-400'
      : 'bg-sky-600'
  const badge = arrived
    ? 'bg-emerald-500 text-white'
    : status === 'nearby'
      ? 'bg-amber-400 text-amber-950'
      : status === 'approaching'
        ? isCarrier
          ? 'bg-teal-700 text-teal-50'
          : 'bg-sky-200 text-sky-900'
        : isCarrier
          ? 'bg-teal-800 text-teal-100'
          : 'bg-slate-100 text-slate-700'

  return (
    <div className={`mt-3 rounded-xl border p-3 ${shell}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
            {arrived ? `At ${stopLabel}` : `Distance to ${stopLabel}`}
          </p>
          <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
            {arrived ? '0 m' : distanceLabel || '—'}
          </p>
          <p className="mt-1 text-xs opacity-80">
            {arrived
              ? isCarrier
                ? stopLabel === 'pickup'
                  ? 'You have arrived — mark picked up when the load is on the truck.'
                  : 'You have arrived — mark the job complete after delivery.'
                : stopLabel === 'pickup'
                  ? 'Your mover has arrived at pickup.'
                  : 'Your mover has arrived at delivery.'
              : [
                  etaLabel ? `${etaLabel} away` : null,
                  proximity.roadDistanceMeters != null
                    ? 'road distance'
                    : 'straight-line estimate',
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${badge}`}
        >
          {PROXIMITY_LABELS[status] || status}
        </span>
      </div>

      <div className={`mt-3 h-2 overflow-hidden rounded-full ${barTrack}`}>
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${barFill}`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mt-1.5 text-[11px] opacity-70">
        {arrived ? 'Trip leg complete' : `${progress}% of the way there`}
      </p>

      {eta && !arrived ? (
        <p className="mt-2 text-xs opacity-80">
          ETA{' '}
          {[eta.earliestAt, eta.latestAt]
            .map((time) =>
              new Date(time).toLocaleTimeString('en-NZ', {
                hour: 'numeric',
                minute: '2-digit',
                timeZone: 'Pacific/Auckland',
              }),
            )
            .join(' – ')}{' '}
          NZ
          {eta.delayMinutes > 0
            ? ` · ~${eta.delayMinutes} min later than first estimate`
            : ''}
        </p>
      ) : null}
    </div>
  )
}

function storageKey(endpoint) {
  return `me:live-location:${endpoint}`
}

function isLocationBlockedByPage() {
  const policy = document.permissionsPolicy ?? document.featurePolicy
  return policy?.allowsFeature?.('geolocation') === false
}

function isPermissionDenied(error) {
  const denied =
    typeof GeolocationPositionError !== 'undefined'
      ? GeolocationPositionError.PERMISSION_DENIED
      : 1
  return error?.code === denied || error?.code === 1
}

function isWindowsClient() {
  if (typeof navigator === 'undefined') return false
  return /Windows/i.test(navigator.userAgent || '') || /Win/.test(navigator.platform || '')
}

async function queryGeoPermission() {
  try {
    if (!navigator.permissions?.query) return null
    const status = await navigator.permissions.query({ name: 'geolocation' })
    return status?.state || null
  } catch {
    return null
  }
}

function clearSavedSession(endpoint) {
  try {
    sessionStorage.removeItem(storageKey(endpoint))
  } catch {
    /* ignore */
  }
}

function geoErrorMessage(error, permissionState = null) {
  if (isLocationBlockedByPage()) {
    return 'This tab cannot use location (blocked by the page). Open MovingEasy in Chrome or Edge — not an in-app / embedded browser.'
  }
  if (isPermissionDenied(error) || permissionState === 'denied') {
    if (isWindowsClient()) {
      return 'Windows or the browser blocked location. Turn on Location services and “Let desktop apps access your location” (Win+I → Privacy & security → Location), then set this site to Allow (padlock → Location). Reload and try again.'
    }
    return 'Location is blocked for this site. Click the padlock in the address bar → Location → Allow, then reload and try Start sharing again.'
  }
  if (error?.code === 2) {
    if (isWindowsClient()) {
      return 'No GPS fix from Windows. Confirm Location services are on (Win+I → Privacy & security → Location), then try again outdoors or near a window.'
    }
    return 'Could not get a GPS fix. Move somewhere with a clearer signal and try again.'
  }
  if (error?.code === 3) {
    return 'Location request timed out. Check GPS is on and try again.'
  }
  return error?.message || 'Could not share your location.'
}

function readPosition(options) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  })
}

/** Prefer a quick fix first; fall back to high-accuracy GPS. */
async function getInitialPosition() {
  try {
    return await readPosition({
      enableHighAccuracy: false,
      maximumAge: 60_000,
      timeout: 10_000,
    })
  } catch (first) {
    if (isPermissionDenied(first)) throw first
    return readPosition({
      enableHighAccuracy: true,
      maximumAge: 5_000,
      timeout: 20_000,
    })
  }
}

function formatSeconds(s) {
  if (s == null || !Number.isFinite(s)) return null
  return formatDuration(s)
}

function LiveTrackingMap({
  latitude,
  longitude,
  destLat,
  destLng,
  destLabel,
  leg,
  proximity,
  stale,
  carrierLabel,
  tone = 'customer',
}) {
  const hasDest =
    typeof destLat === 'number' &&
    Number.isFinite(destLat) &&
    typeof destLng === 'number' &&
    Number.isFinite(destLng)

  const markers = useMemo(() => {
    const list = [
      {
        id: 'carrier',
        position: { lat: latitude, lng: longitude },
        popup: stale ? `${carrierLabel} (last known)` : carrierLabel,
      },
    ]
    if (hasDest) {
      list.push({
        id: 'destination',
        position: { lat: destLat, lng: destLng },
        popup: destLabel || 'Destination',
      })
    }
    return list
  }, [
    latitude,
    longitude,
    destLat,
    destLng,
    destLabel,
    stale,
    carrierLabel,
    hasDest,
  ])

  // Only pass destination as delivery pin — carrier stays a plain marker so
  // we don't double-render green/red job pins on top of live tracking.
  const delivery = useMemo(
    () =>
      hasDest
        ? {
            address: destLabel || 'Destination',
            latitude: destLat,
            longitude: destLng,
          }
        : null,
    [hasDest, destLat, destLng, destLabel],
  )

  // Exact position for the carrier pin; rounded origin for route fetch so
  // 5s GPS ticks don't spam OSRM (~110 m grid).
  const pickup = useMemo(() => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
    return {
      address: carrierLabel,
      latitude: Math.round(latitude * 1000) / 1000,
      longitude: Math.round(longitude * 1000) / 1000,
    }
  }, [latitude, longitude, carrierLabel])

  const initialRoute = useMemo(() => {
    if (!leg?.coordinates?.length) return null
    return {
      coordinates: leg.coordinates,
      distanceMeters: leg.distanceMeters || 0,
      durationSeconds: leg.durationSeconds || 0,
      steps: [],
      via: leg.via || null,
    }
  }, [leg])

  const distanceChip =
    proximity && !stale
      ? proximity.arrived
        ? 'Arrived'
        : formatKmPrecise(proximity.distanceMeters)
      : null

  return (
    <div
      className={`relative mt-3 h-72 overflow-hidden rounded-xl border ${
        tone === 'carrier' ? 'border-teal-700' : 'border-sky-200'
      }`}
    >
      <LeafletMap
        center={{ lat: latitude, lng: longitude }}
        zoom={14}
        height="100%"
        markers={markers}
        pickup={pickup}
        delivery={delivery}
        showRoute={!!pickup && !!delivery}
        initialRoute={initialRoute}
        showEndpointMarkers={false}
        showDistance
        showDuration
        scrollWheelZoom={false}
      />
      {distanceChip ? (
        <div
          className={`pointer-events-none absolute right-3 top-3 z-[1000] rounded-xl px-3 py-2 text-sm font-bold shadow-lg ${
            tone === 'carrier'
              ? 'bg-amber-400 text-teal-950'
              : 'bg-sky-700 text-white'
          }`}
        >
          {distanceChip}
          {!proximity?.arrived && proximity?.durationSeconds != null ? (
            <span className="mt-0.5 block text-[10px] font-semibold opacity-90">
              {formatSeconds(proximity.durationSeconds)} away
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function CarrierLocation({ endpoint, destination }) {
  const [sharing, setSharing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [selfPos, setSelfPos] = useState(null)
  const [leg, setLeg] = useState(null)
  const [eta, setEta] = useState(null)
  const [proximity, setProximity] = useState(null)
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
      operation.current = null
    }
  }, [clearWatch, clearTimers])

  async function refreshLiveOverlay() {
    try {
      const data = await apiGet(endpoint)
      if (!mounted.current) return
      setLeg(data.leg || null)
      setEta(data.eta || null)
      setProximity(data.proximity || null)
      if (data.location) {
        setSelfPos({
          latitude: data.location.latitude,
          longitude: data.location.longitude,
          accuracy: data.location.accuracy,
          updatedAt: data.location.updatedAt,
        })
      }
    } catch {
      /* ignore — overlay is best-effort */
    }
  }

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
    void refreshLiveOverlay()
  }

  function scheduleNext(current) {
    if (operation.current !== current) return
    current.timer = setTimeout(async () => {
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            maximumAge: 5_000,
            timeout: 12_000,
          })
        })
        await publishPosition(current, pos.coords)
        scheduleNext(current)
      } catch (error) {
        if (isPermissionDenied(error)) {
          await stop(current, geoErrorMessage(error))
          return
        }
        errorCount.current += 1
        if (errorCount.current >= MAX_TRANSIENT_ERRORS) {
          await stop(
            current,
            geoErrorMessage(error) ||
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

  async function resumeOrStart(existingSessionId, { silent = false } = {}) {
    if (operation.current) return
    if (!window.isSecureContext) {
      setMessage(
        'Location needs a secure page (HTTPS or localhost). Open http://localhost:3000 — LAN IPs like 192.168.x.x over HTTP cannot use GPS.',
      )
      return
    }
    if (isLocationBlockedByPage()) {
      setMessage(
        'This tab blocks location. Use Chrome or Edge directly — Cursor’s preview / in-app browsers often cannot share GPS.',
      )
      return
    }
    if (!navigator.geolocation) {
      setMessage('Location sharing needs a browser with GPS access.')
      return
    }

    const permissionState = await queryGeoPermission()
    if (permissionState === 'denied') {
      clearSavedSession(endpoint)
      if (!silent) setMessage(geoErrorMessage({ code: 1 }, 'denied'))
      return
    }
    // Auto-resume only works when permission is already granted (no gesture).
    if (silent && permissionState && permissionState !== 'granted') {
      clearSavedSession(endpoint)
      return
    }

    const current = {
      timer: null,
      sessionId: existingSessionId || null,
    }
    operation.current = current
    errorCount.current = 0
    setBusy(true)
    setMessage(existingSessionId ? 'Resuming location sharing…' : 'Asking for location…')

    try {
      const first = await getInitialPosition()
      if (operation.current !== current) return

      if (!current.sessionId) {
        const { sessionId } = await apiPost(endpoint, {})
        current.sessionId = sessionId
      }
      if (operation.current !== current) return

      try {
        sessionStorage.setItem(storageKey(endpoint), current.sessionId)
      } catch {
        /* ignore */
      }

      await publishPosition(current, first.coords)
      beginWatch(current)
      scheduleNext(current)
    } catch (error) {
      if (existingSessionId && error?.status === 409) {
        clearSavedSession(endpoint)
        operation.current = null
        setBusy(false)
        setSharing(false)
        setMessage('Previous sharing session expired. Start sharing again.')
        return
      }
      if (isPermissionDenied(error)) clearSavedSession(endpoint)
      const msg = silent ? '' : geoErrorMessage(error, permissionState)
      await stop(current, msg)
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
          setLeg(null)
          setEta(null)
          setProximity(null)
          setBusy(false)
        }
      }
    }
  }

  useEffect(() => {
    let saved = null
    try {
      saved = sessionStorage.getItem(storageKey(endpoint))
    } catch {
      saved = null
    }
    if (!saved) return
    // Silent: only resume when permission already granted; avoid a false
    // "denied" flash before the carrier taps Start sharing.
    const timer = setTimeout(
      () => void resumeOrStart(saved, { silent: true }),
      0,
    )
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint])

  const refreshPositionWhenVisible = useEffectEvent(() => {
    const current = operation.current
    if (document.visibilityState !== 'visible' || !current?.sessionId) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void publishPosition(current, pos.coords).catch(() => {})
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 },
    )
  })

  useEffect(() => {
    const onVisible = () => refreshPositionWhenVisible()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const dest =
    destination?.stop === 'delivery'
      ? {
          lat: destination.deliveryLat,
          lng: destination.deliveryLng,
          label: 'Delivery',
        }
      : {
          lat: destination?.pickupLat,
          lng: destination?.pickupLng,
          label: 'Pickup',
        }

  return (
    <section className="mt-4 rounded-2xl border border-teal-300 bg-teal-950 p-4 text-sm text-teal-50">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-300">
        Carrier tool
      </p>
      <h3 className="mt-1 font-semibold text-white">Broadcast your GPS</h3>
      <p className="mt-1 text-teal-100/90">
        Push your live position to the customer. Allow location when asked.
        Keep this tab open while sharing.
      </p>
      <button
        type="button"
        disabled={busy}
        className="mt-3 rounded-xl bg-amber-400 px-3 py-2 font-semibold text-teal-950 hover:bg-amber-300 disabled:opacity-50"
        onClick={() =>
          sharing ? stop(operation.current) : resumeOrStart(null)
        }
      >
        {busy ? 'Please wait…' : sharing ? 'Stop sharing' : 'Start sharing'}
      </button>
      <div className="mt-2 text-teal-200" role="status">
        {message || (sharing ? 'Broadcasting live route to customer.' : '')}
      </div>
      {message && /location|GPS|blocked|denied|padlock/i.test(message) ? (
        <ol className="mt-3 list-decimal space-y-1 rounded-xl border border-amber-500/40 bg-amber-400/10 px-4 py-3 text-xs text-amber-100">
          <li>
            Use <strong>Chrome or Edge</strong> at{' '}
            <code className="text-amber-50">http://localhost:3000</code> (not
            Cursor preview / in-app browser).
          </li>
          <li>
            Windows: <strong>Win+I</strong> → Privacy &amp; security → Location
            → turn on Location services and{' '}
            <strong>Let desktop apps access your location</strong>.
          </li>
          <li>
            In the address bar, open the padlock → Location →{' '}
            <strong>Allow</strong>, then reload and tap Start sharing.
          </li>
        </ol>
      ) : null}
      <ProximityPanel
        proximity={proximity}
        eta={eta}
        role="carrier"
        stale={false}
      />
      {selfPos && (
        <LiveTrackingMap
          latitude={selfPos.latitude}
          longitude={selfPos.longitude}
          destLat={dest.lat}
          destLng={dest.lng}
          destLabel={dest.label}
          leg={leg}
          proximity={proximity}
          stale={false}
          carrierLabel="You"
          tone="carrier"
        />
      )}
    </section>
  )
}

function CustomerLocation({ endpoint, destination }) {
  const [location, setLocation] = useState(null)
  const [eta, setEta] = useState(null)
  const [leg, setLeg] = useState(null)
  const [proximity, setProximity] = useState(null)
  const [message, setMessage] = useState('Checking for a location update…')

  useEffect(() => {
    let cancelled = false
    let timer

    async function refresh() {
      try {
        const data = await apiGet(endpoint)
        if (cancelled) return
        const latest = data.location
        setLocation(
          latest
            ? {
                ...latest,
                stale: Date.now() - Date.parse(latest.updatedAt) > FRESH_FOR_MS,
              }
            : null,
        )
        setEta(data.eta?.latestAt > Date.now() ? data.eta : null)
        setLeg(data.leg || null)
        setProximity(data.proximity || null)
        setMessage('')
      } catch (error) {
        if (cancelled) return
        if (error.status === 404) {
          setLocation(null)
          setEta(null)
          setLeg(null)
          setProximity(null)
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
  const stop =
    proximity?.stop || leg?.stop || eta?.stop || destination?.stop || 'pickup'
  const destLat =
    stop === 'delivery' ? destination?.deliveryLat : destination?.pickupLat
  const destLng =
    stop === 'delivery' ? destination?.deliveryLng : destination?.pickupLng

  return (
    <section className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-sm text-slate-700">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
        Customer view
      </p>
      <h3 className="mt-1 font-semibold text-slate-900">
        Watch the mover on the map
      </h3>
      <p className="mt-1" role="status">
        {message ||
          (location
            ? `${stale ? 'Last known position at ' : 'Live at '}${new Date(
                location.updatedAt,
              ).toLocaleTimeString()} · ~${Math.round(
                location.accuracy || 0,
              )} m accuracy`
            : 'Waiting for your mover to start sharing location.')}
      </p>
      <ProximityPanel
        proximity={proximity}
        eta={eta}
        role="customer"
        stale={!!stale}
      />
      {location && (
        <LiveTrackingMap
          latitude={location.latitude}
          longitude={location.longitude}
          destLat={destLat}
          destLng={destLng}
          destLabel={stop === 'pickup' ? 'Pickup' : 'Delivery'}
          leg={leg}
          proximity={proximity}
          stale={!!stale}
          carrierLabel="Carrier"
          tone="customer"
        />
      )}
    </section>
  )
}

/**
 * @param {{ bookingId: string, role: 'customer'|'carrier', destination?: {
 *   stop?: 'pickup'|'delivery',
 *   pickupLat?: number, pickupLng?: number,
 *   deliveryLat?: number, deliveryLng?: number,
 * } }} props
 */
export default function BookingLocation({ bookingId, role, destination }) {
  const endpoint =
    '/api/bookings/' + encodeURIComponent(bookingId) + '/location'
  return role === 'carrier' ? (
    <CarrierLocation
      key={endpoint}
      endpoint={endpoint}
      destination={destination}
    />
  ) : (
    <CustomerLocation
      key={endpoint}
      endpoint={endpoint}
      destination={destination}
    />
  )
}
