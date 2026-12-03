'use client'

import { useEffect, useRef, useState } from 'react'
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/client'

const UPDATE_INTERVAL_MS = 10_000
const FRESH_FOR_MS = 30_000

function readPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 5_000,
      timeout: 8_000,
    })
  })
}

function CarrierLocation({ endpoint }) {
  const [sharing, setSharing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const operation = useRef(null)

  useEffect(() => () => {
    const current = operation.current
    operation.current = null
    if (!current) return
    clearTimeout(current.timer)
    if (current.sessionId) {
      apiDelete(endpoint, { sessionId: current.sessionId }).catch(() => {})
    }
  }, [endpoint])

  async function start() {
    if (operation.current) return
    if (!navigator.geolocation) {
      setMessage('Location sharing requires a browser with location access enabled.')
      return
    }
    const current = { timer: null, sessionId: null }
    operation.current = current
    setBusy(true)
    setMessage('')

    try {
      const first = await readPosition()
      if (operation.current !== current) return
      const { sessionId } = await apiPost(endpoint, {})
      current.sessionId = sessionId
      if (operation.current !== current) {
        await apiDelete(endpoint, { sessionId: current.sessionId })
        return
      }

      async function publish(position) {
        if (operation.current !== current) return
        const { latitude, longitude, accuracy } = position.coords
        await apiPatch(endpoint, { sessionId: current.sessionId, latitude, longitude, accuracy })
        if (operation.current !== current) return
        setSharing(true)
        setMessage('')
        current.timer = setTimeout(async () => {
          try {
            await publish(await readPosition())
          } catch (error) {
            await stop(current, error?.message || 'Location updates stopped.')
          }
        }, UPDATE_INTERVAL_MS)
      }
      await publish(first)
    } catch (error) {
      await stop(current, error?.message || 'Could not share your location.')
    } finally {
      if (operation.current === current) setBusy(false)
    }
  }

  async function stop(current, reason = '') {
    if (!current || operation.current !== current) return
    clearTimeout(current.timer)
    setSharing(false)
    setBusy(true)
    setMessage(reason)
    try {
      if (current.sessionId) await apiDelete(endpoint, { sessionId: current.sessionId })
    } catch {
      setMessage('Updates stopped. The last position will expire automatically.')
    } finally {
      if (operation.current === current) {
        operation.current = null
        setBusy(false)
      }
    }
  }

  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <h3 className="font-semibold text-slate-900">Share live location</h3>
      <p className="mt-1">Share your position with this booking?s customer. When arrival estimates are enabled, rounded coordinates are sent to the routing service. Keep this page open and stop sharing when you?re done.</p>
      <button type="button" disabled={busy} className="mt-3 rounded-lg bg-teal-800 px-3 py-2 font-semibold text-white disabled:opacity-50"
        onClick={() => sharing ? stop(operation.current) : start()}>
        {busy ? 'Please wait?' : sharing ? 'Stop sharing' : 'Start sharing'}
      </button>
      <div className="mt-2" role="status">{message || (sharing ? 'Location sharing is on.' : '')}</div>
    </section>
  )
}

function CustomerLocation({ endpoint }) {
  const [location, setLocation] = useState(null)
  const [eta, setEta] = useState(null)
  const [message, setMessage] = useState('Checking for a location update?')

  useEffect(() => {
    let cancelled = false
    let timer
    async function refresh() {
      try {
        const { location: latest, eta: estimate } = await apiGet(endpoint)
        if (cancelled) return
        setLocation(latest ? {
          ...latest,
          stale: Date.now() - Date.parse(latest.updatedAt) > FRESH_FOR_MS,
        } : null)
        setEta(estimate?.latestAt > Date.now() ? estimate : null)
        setMessage('')
      } catch (error) {
        if (cancelled) return
        setLocation(null)
        setEta(null)
        if (error.status === 404) {
          setMessage('Location sharing is unavailable for this booking.')
          return
        }
        setMessage('Could not refresh the location. Retrying?')
      }
      if (!cancelled) timer = setTimeout(refresh, UPDATE_INTERVAL_MS)
    }
    refresh()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [endpoint])

  const stale = location?.stale
  const mapUrl = location
    ? 'https://www.openstreetmap.org/?mlat=' + location.latitude + '&mlon=' + location.longitude
      + '#map=16/' + location.latitude + '/' + location.longitude
    : null

  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
      <h3 className="font-semibold text-slate-900">Carrier location</h3>
      <p className="mt-1" role="status">
        {message || (location
          ? (stale ? 'Last known position at ' : 'Updated at ') + new Date(location.updatedAt).toLocaleTimeString()
            + ' ? accuracy about ' + Math.round(location.accuracy) + ' m'
          : 'The carrier is not sharing a location right now.')}
      </p>
      {eta && !stale && (
        <div className="mt-3 rounded-lg bg-teal-50 p-3 text-teal-950">
          <p className="font-semibold">
            Estimated {eta.stop === 'pickup' ? 'pickup' : 'delivery'} arrival
          </p>
          <p>{[eta.earliestAt, eta.latestAt].map(time => new Date(time).toLocaleTimeString(
            'en-NZ', { hour: 'numeric', minute: '2-digit', timeZone: 'Pacific/Auckland' },
          )).join(' ? ')} NZ time</p>
          <p className="mt-1 text-xs">Road estimate. Traffic and loading may change the arrival time.</p>
          {eta.delayMinutes > 0 && (
            <p role="status" className="mt-2 font-semibold text-amber-900">
              Arrival is estimated to be about {eta.delayMinutes} minutes later than the first estimate for this leg.
            </p>
          )}
        </div>
      )}
      {mapUrl && (
        <a className="mt-2 inline-block font-semibold text-teal-800 underline" href={mapUrl}
          target="_blank" rel="noopener noreferrer">
          {stale ? 'Open last known position' : 'Open position'} in OpenStreetMap
        </a>
      )}
    </section>
  )
}

export default function BookingLocation({ bookingId, role }) {
  const endpoint = '/api/bookings/' + encodeURIComponent(bookingId) + '/location'
  return role === 'carrier'
    ? <CarrierLocation key={endpoint} endpoint={endpoint} />
    : <CustomerLocation key={endpoint} endpoint={endpoint} />
}
