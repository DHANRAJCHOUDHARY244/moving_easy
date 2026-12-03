'use client'

import { io } from 'socket.io-client'

let socket = null

/** Production API host (Vercel cannot proxy WebSockets to Express). */
const PROD_SOCKET_URL = 'https://srv2224859.hstgr.cloud'

function socketUrl() {
  const fromEnv = String(
    process.env.NEXT_PUBLIC_SOCKET_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      '',
  ).replace(/\/$/, '')
  if (fromEnv) return fromEnv

  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'movingeasy.co.nz' || host === 'www.movingeasy.co.nz') {
      return PROD_SOCKET_URL
    }
  }

  return undefined
}

export async function fetchSocketToken() {
  try {
    const res = await fetch('/api/auth/socket-token', {
      credentials: 'include',
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data = await res.json()
    const token = data?.token ?? data?.data?.token
    return typeof token === 'string' && token ? token : null
  } catch {
    return null
  }
}

export function getSocket() {
  return socket
}

export async function connectSocket() {
  if (typeof window === 'undefined') return null
  if (socket?.connected) return socket

  const token = await fetchSocketToken()
  const url = socketUrl()

  if (!socket) {
    socket = io(url, {
      path: '/socket.io',
      withCredentials: true,
      auth: token ? { token } : {},
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      autoConnect: true,
    })
  } else {
    if (token) socket.auth = { token }
    if (!socket.connected) socket.connect()
  }

  return socket
}

/** Refresh auth on an existing connection with a fresh access token. */
export async function rebindSocketAuth() {
  const sock = socket || (await connectSocket())
  if (!sock) return null
  const token = await fetchSocketToken()
  if (token) sock.auth = { token }
  if (!sock.connected) {
    sock.connect()
  } else {
    sock.emit('auth:rebind', token ? { token } : {})
  }
  return sock
}

export function disconnectSocket() {
  if (!socket) return
  socket.removeAllListeners()
  socket.disconnect()
  socket = null
}
