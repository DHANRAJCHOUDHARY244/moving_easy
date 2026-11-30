import { createHash, randomInt, timingSafeEqual } from 'crypto'
import { getDb } from '@/lib/db'

export const OTP_PURPOSE = {
  VERIFY_OTP: 'VERIFY_OTP',
  FORGOT_PASSWORD_OTP: 'FORGOT_PASSWORD_OTP',
}

const OTP_TTL_MS = 10 * 60 * 1000

function hashCode(code) {
  return createHash('sha256').update(String(code)).digest('hex')
}

function safeEqualHash(a, b) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ba.length !== bb.length) return false
  return timingSafeEqual(ba, bb)
}

export function generateOtpCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

export async function issueOtp(email, purpose) {
  const db = getDb()
  const normalized = email.trim().toLowerCase()
  const code = generateOtpCode()
  const code_hash = hashCode(code)
  const expires_at = new Date(Date.now() + OTP_TTL_MS).toISOString()

  await db
    .from('auth_otps')
    .update({ consumed_at: new Date().toISOString() })
    .eq('email', normalized)
    .eq('purpose', purpose)
    .is('consumed_at', null)

  const { error } = await db.from('auth_otps').insert({
    email: normalized,
    code_hash,
    purpose,
    expires_at,
  })
  if (error) throw error

  return { code, email: normalized, expires_at }
}

export async function verifyOtp(email, purpose, code) {
  const db = getDb()
  const normalized = email.trim().toLowerCase()
  const { data: row, error } = await db
    .from('auth_otps')
    .select('id, code_hash, expires_at')
    .eq('email', normalized)
    .eq('purpose', purpose)
    .is('consumed_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  if (!row) return { ok: false, error: 'Invalid or expired code' }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: 'Invalid or expired code' }
  }
  if (!safeEqualHash(row.code_hash, hashCode(code.trim()))) {
    return { ok: false, error: 'Invalid or expired code' }
  }

  await db
    .from('auth_otps')
    .update({ consumed_at: new Date().toISOString() })
    .eq('id', row.id)

  return { ok: true }
}
