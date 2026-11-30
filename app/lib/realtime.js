/**
 * Socket.IO realtime helpers (shared by custom server + API routes).
 * The HTTP server sets the io instance on globalThis.__meIo.
 */

const REFRESH_TYPES = new Set([
  'new_quote',
  'quote_accepted',
  'booking_completed',
  'booking_cancelled',
  'job_cancelled',
  'chat_message',
  'new_review',
  'new_job',
])

export function getIO() {
  return globalThis.__meIo || null
}

export function setIO(io) {
  globalThis.__meIo = io
}

export function userRoom(userId) {
  return `user:${String(userId)}`
}

/** Emit an event to one user's room. Safe no-op if sockets aren't up. */
export function emitToUser(userId, event, payload = {}) {
  if (!userId) return
  const io = getIO()
  if (!io) return
  try {
    io.to(userRoom(userId)).emit(event, payload)
  } catch (err) {
    console.error('[realtime] emit failed:', err?.message || err)
  }
}

export function emitToUsers(userIds, event, payload = {}) {
  for (const id of new Set((userIds || []).filter(Boolean).map(String))) {
    emitToUser(id, event, payload)
  }
}

/** Ask connected clients to router.refresh() */
export function emitRefresh(userId, reason = 'data') {
  emitToUser(userId, 'refresh', { reason, at: new Date().toISOString() })
}

export function shouldAutoRefresh(notificationType) {
  return REFRESH_TYPES.has(notificationType)
}
