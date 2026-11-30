import mongoose from 'mongoose'

const SECRET_KEYS = new Set([
  'password_hash',
  'code_hash',
  'jti_hash',
  '__v',
])

/** True for Mongo ObjectId (24 hex) or legacy UUID strings. */
export function isValidId(value) {
  if (typeof value !== 'string' || !value) return false
  if (/^[0-9a-f]{24}$/i.test(value)) return true
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  )
}

export function toObjectId(value) {
  if (value == null || value === '') return value
  if (value instanceof mongoose.Types.ObjectId) return value
  if (typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value)) {
    return new mongoose.Types.ObjectId(value)
  }
  return value
}

export function maybeObjectId(value) {
  if (Array.isArray(value)) return value.map(maybeObjectId)
  return toObjectId(value)
}

/** Flatten mongoose doc / lean object to supabase-like row with `id` string. */
export function toRow(doc, { stripSecrets = false } = {}) {
  if (doc == null) return null
  const raw =
    typeof doc.toObject === 'function'
      ? doc.toObject({ virtuals: false, depopulate: true })
      : { ...doc }

  const out = {}
  for (const [key, val] of Object.entries(raw)) {
    if (key === '_id') continue
    if (stripSecrets && SECRET_KEYS.has(key)) continue
    out[key] = serializeValue(val)
  }
  out.id = String(raw._id)
  return out
}

function serializeValue(val) {
  if (val == null) return val
  if (val instanceof Date) return val.toISOString()
  if (val instanceof mongoose.Types.ObjectId) return String(val)
  if (Array.isArray(val)) return val.map(serializeValue)
  if (typeof val === 'object' && val._id) {
    return toRow(val)
  }
  if (typeof val === 'object' && val.constructor === Object) {
    const nested = {}
    for (const [k, v] of Object.entries(val)) {
      nested[k] = serializeValue(v)
    }
    return nested
  }
  return val
}

export function stripSecrets(obj) {
  if (!obj || typeof obj !== 'object') return obj
  const out = { ...obj }
  for (const k of SECRET_KEYS) delete out[k]
  delete out.__v
  return out
}
