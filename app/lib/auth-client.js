'use client'

let refreshPromise = null

const GUEST_PATH_PREFIXES = [
  '/login',
  '/register',
  '/carrier-register',
  '/forgot-password',
  '/verify-email',
  '/set-password',
]

function isGuestPath(pathname = '') {
  return GUEST_PATH_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  )
}

export async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('refresh_failed')
        return true
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

/** fetch with credentials; on 401 try refresh once then retry */
export async function apiFetch(input, init = {}) {
  const opts = { ...init, credentials: 'include' }
  let res = await fetch(input, opts)
  if (res.status === 401) {
    try {
      await refreshSession()
      res = await fetch(input, opts)
    } catch {
      if (typeof window !== 'undefined') {
        const path = window.location.pathname || '/'
        // Never send guests into /login?refresh=1 from here — that caused redirect loops
        if (!isGuestPath(path)) {
          window.location.href = `/login?redirect=${encodeURIComponent(path)}`
        }
      }
      throw new Error('unauthorized')
    }
  }
  return res
}

export function startSilentRefresh() {
  if (typeof window === 'undefined') return () => {}

  let stopped = false
  let intervalId = 0

  const stop = () => {
    stopped = true
    if (intervalId) window.clearInterval(intervalId)
    intervalId = 0
  }

  const tick = async () => {
    if (stopped) return
    if (isGuestPath(window.location.pathname)) return

    try {
      await refreshSession()
      try {
        const { getSocket } = await import('@/lib/socket-client')
        const sock = getSocket()
        if (sock?.connected) sock.emit('auth:rebind')
        else sock?.connect()
      } catch {
        /* socket optional */
      }
    } catch {
      // No refresh cookie / logged out — stop polling to avoid 401 spam
      stop()
    }
  }

  // Guests on auth pages: never hit refresh
  if (isGuestPath(window.location.pathname)) {
    return () => {}
  }

  tick()
  intervalId = window.setInterval(tick, 90 * 1000)
  const onFocus = () => tick()
  const onVis = () => {
    if (document.visibilityState === 'visible') tick()
  }
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onVis)
  return () => {
    stop()
    window.removeEventListener('focus', onFocus)
    document.removeEventListener('visibilitychange', onVis)
  }
}
