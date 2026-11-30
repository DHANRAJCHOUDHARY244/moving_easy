const buckets = new Map()

/**
 * Simple in-memory sliding window. Fine for single-node /dev.
 * key: string, limit: max hits, windowMs: window length
 */
export function rateLimit(key, { limit = 5, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now()
  let entry = buckets.get(key)
  if (!entry || now - entry.start >= windowMs) {
    entry = { start: now, count: 0 }
    buckets.set(key, entry)
  }
  entry.count += 1
  if (entry.count > limit) {
    return { ok: false, remaining: 0 }
  }
  return { ok: true, remaining: limit - entry.count }
}

export function clientIp(req) {
  const xf = req.headers.get('x-forwarded-for')
  if (xf) return xf.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}
