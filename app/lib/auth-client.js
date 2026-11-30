'use client'

let refreshPromise = null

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
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`
      }
      throw new Error('unauthorized')
    }
  }
  return res
}

export function startSilentRefresh() {
  if (typeof window === 'undefined') return () => {}
  const tick = async () => {
    try {
      await refreshSession()
      // Keep Socket.IO bound after access-token rotation
      try {
        const { getSocket } = await import('@/lib/socket-client')
        const sock = getSocket()
        if (sock?.connected) sock.emit('auth:rebind')
        else sock?.connect()
      } catch {
        /* socket optional */
      }
    } catch {
      /* ignore — login gate handles hard failure */
    }
  }
  tick()
  // Access JWT is 5 minutes — refresh often so carrier status (cst) stays fresh
  const id = window.setInterval(tick, 90 * 1000)
  const onFocus = () => tick()
  const onVis = () => {
    if (document.visibilityState === 'visible') tick()
  }
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onVis)
  return () => {
    window.clearInterval(id)
    window.removeEventListener('focus', onFocus)
    document.removeEventListener('visibilitychange', onVis)
  }
}
