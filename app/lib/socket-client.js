'use client'

import { io } from 'socket.io-client'

let socket = null

export function getSocket() {
  return socket
}

export function connectSocket() {
  if (typeof window === 'undefined') return null
  if (socket?.connected) return socket

  if (!socket) {
    socket = io({
      path: '/socket.io',
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      autoConnect: true,
    })
  } else if (!socket.connected) {
    socket.connect()
  }

  return socket
}

export function disconnectSocket() {
  if (!socket) return
  socket.removeAllListeners()
  socket.disconnect()
  socket = null
}
