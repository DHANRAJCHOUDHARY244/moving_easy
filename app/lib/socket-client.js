'use client'

import { io } from 'socket.io-client'

let socket = null

function socketUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    ''
  return String(raw).replace(/\/$/, '') || undefined
}

async function fetchSocketToken() {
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

export function disconnectSocket() {
  if (!socket) return
  socket.removeAllListeners()
  socket.disconnect()
  socket = null
}
