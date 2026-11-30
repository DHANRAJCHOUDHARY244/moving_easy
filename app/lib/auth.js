import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { getDb } from '@/lib/db'
import { getAccountFlags } from '@/lib/account-flags'
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REMEMBER_COOKIE,
  ACCESS_TTL_SEC,
  REFRESH_TTL_SEC,
  REFRESH_SESSION_TTL_SEC,
  cookieOptions,
  hashJti,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '@/lib/jwt'

const BCRYPT_ROUNDS = 12

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(password, passwordHash) {
  if (!passwordHash) return false
  return bcrypt.compare(password, passwordHash)
}

export async function getProfileByEmail(email) {
  const db = getDb()
  const { data } = await db
    .from('profiles')
    .select(
      'id, email, password_hash, role, is_admin, is_superadmin, first_name, last_name, token_version, email_verified_at',
    )
    .eq('email', email.trim().toLowerCase())
    .maybeSingle()
  return data
}

export async function getProfileById(id) {
  const db = getDb()
  const { data } = await db
    .from('profiles')
    .select(
      'id, email, password_hash, role, is_admin, is_superadmin, first_name, last_name, token_version, email_verified_at, phone, created_at',
    )
    .eq('id', id)
    .maybeSingle()
  return data
}

export function isStaffAdmin(profile) {
  return !!(profile?.is_superadmin || profile?.is_admin)
}

async function persistRefreshToken({ userId, jti, userAgent, ip, ttlSec }) {
  const db = getDb()
  const expires_at = new Date(
    Date.now() + (ttlSec || REFRESH_TTL_SEC) * 1000,
  ).toISOString()
  const { error } = await db.from('refresh_tokens').insert({
    user_id: userId,
    jti_hash: hashJti(jti),
    expires_at,
    user_agent: userAgent || null,
    ip: ip || null,
  })
  if (error) throw error
}

export async function setAuthCookies(
  cookieStore,
  { accessToken, refreshToken, remember = true },
) {
  const session = !remember
  const refreshTtl = remember ? REFRESH_TTL_SEC : REFRESH_SESSION_TTL_SEC
  cookieStore.set(
    ACCESS_COOKIE,
    accessToken,
    cookieOptions(ACCESS_TTL_SEC, { session }),
  )
  cookieStore.set(
    REFRESH_COOKIE,
    refreshToken,
    cookieOptions(refreshTtl, { session }),
  )
  // Non-httpOnly so refresh can read preference client-side if needed;
  // still used server-side on token rotation.
  cookieStore.set(REMEMBER_COOKIE, remember ? '1' : '0', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    ...(session ? {} : { maxAge: refreshTtl }),
  })
}

export async function clearAuthCookies(cookieStore) {
  cookieStore.set(ACCESS_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
  cookieStore.set(REFRESH_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
  cookieStore.set(REMEMBER_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
}

export function readRememberPreference(cookieStore) {
  return cookieStore.get(REMEMBER_COOKIE)?.value !== '0'
}

export async function issueSession(
  profile,
  { userAgent, ip, remember = true } = {},
) {
  const flags = await getAccountFlags(profile.id)
  let carrierStatus = null
  if (profile.role === 'carrier') {
    const db = getDb()
    const { data: cp } = await db
      .from('carrier_profiles')
      .select('application_status')
      .eq('id', profile.id)
      .maybeSingle()
    carrierStatus = cp?.application_status || 'pending'
  }

  const refreshTtl = remember ? REFRESH_TTL_SEC : REFRESH_SESSION_TTL_SEC

  const { token: accessToken } = await signAccessToken({
    userId: profile.id,
    role: profile.role,
    isAdmin: isStaffAdmin(profile),
    tokenVersion: profile.token_version ?? 0,
    mustChangePassword: flags.must_change_password,
    carrierStatus,
  })
  const { token: refreshToken, jti, ttlSec } = await signRefreshToken({
    userId: profile.id,
    ttlSec: refreshTtl,
  })
  await persistRefreshToken({
    userId: profile.id,
    jti,
    userAgent,
    ip,
    ttlSec,
  })
  return {
    accessToken,
    refreshToken,
    remember: !!remember,
    flags,
    carrierStatus,
  }
}

/** Revoke every refresh token + bump token_version (logout all devices). */
export async function revokeAllSessions(userId) {
  const db = getDb()
  const now = new Date().toISOString()
  await db
    .from('refresh_tokens')
    .update({ revoked_at: now })
    .eq('user_id', userId)
    .is('revoked_at', null)

  const { data: profile } = await db
    .from('profiles')
    .select('token_version')
    .eq('id', userId)
    .maybeSingle()

  await db
    .from('profiles')
    .update({ token_version: (profile?.token_version ?? 0) + 1 })
    .eq('id', userId)

  try {
    const { emitToUser } = await import('@/lib/realtime')
    emitToUser(userId, 'session:invalidate', { reason: 'revoked' })
  } catch {
    /* realtime optional */
  }
}

export async function revokeRefreshJti(jti) {
  if (!jti) return
  const db = getDb()
  await db
    .from('refresh_tokens')
    .update({ revoked_at: new Date().toISOString() })
    .eq('jti_hash', hashJti(jti))
    .is('revoked_at', null)
}

export async function refreshSession(
  refreshTokenValue,
  { userAgent, ip, remember } = {},
) {
  const payload = await verifyRefreshToken(refreshTokenValue)
  const db = getDb()
  const { data: row } = await db
    .from('refresh_tokens')
    .select('id, user_id, expires_at, revoked_at')
    .eq('jti_hash', hashJti(payload.jti))
    .maybeSingle()

  if (!row || row.revoked_at || new Date(row.expires_at).getTime() < Date.now()) {
    throw new Error('Invalid refresh token')
  }
  if (row.user_id !== payload.userId) {
    throw new Error('Invalid refresh token')
  }

  await revokeRefreshJti(payload.jti)

  const profile = await getProfileById(payload.userId)
  if (!profile) throw new Error('User not found')

  const flags = await getAccountFlags(profile.id)
  if (!flags.is_active) {
    throw new Error('Account deactivated')
  }

  const keepRemember =
    typeof remember === 'boolean' ? remember : payload.remember !== false

  return issueSession(profile, {
    userAgent,
    ip,
    remember: keepRemember,
  })
}

/**
 * Current user from access JWT + DB token_version check.
 * Returns null if missing/invalid/revoked.
 */
export async function getCurrentUser() {
  const cookieStore = await cookies()
  const access = cookieStore.get(ACCESS_COOKIE)?.value
  if (!access) return null

  let claims
  try {
    claims = await verifyAccessToken(access)
  } catch {
    return null
  }

  const profile = await getProfileById(claims.userId)
  if (!profile) return null
  if ((profile.token_version ?? 0) !== (claims.tokenVersion ?? 0)) {
    return null
  }

  const flags = await getAccountFlags(profile.id)
  if (!flags.is_active) return null

  return {
    id: profile.id,
    email: profile.email,
    role: profile.role || 'customer',
    is_admin: isStaffAdmin(profile),
    is_superadmin: !!profile.is_superadmin,
    first_name: profile.first_name,
    last_name: profile.last_name,
    email_verified_at: profile.email_verified_at,
    token_version: profile.token_version ?? 0,
    phone: profile.phone,
    created_at: profile.created_at,
    is_active: flags.is_active,
    must_change_password: flags.must_change_password,
  }
}

/** Auth user shape for API/page guards (`id`, `email`, metadata). */
export async function getAuthUser() {
  const user = await getCurrentUser()
  if (!user) return null
  return {
    id: user.id,
    email: user.email,
    user_metadata: { first_name: user.first_name },
  }
}

export function homePathForProfile(profile) {
  if (isStaffAdmin(profile)) return '/admin'
  if (profile?.role === 'carrier') return '/dashboard/carrier'
  return '/dashboard'
}
