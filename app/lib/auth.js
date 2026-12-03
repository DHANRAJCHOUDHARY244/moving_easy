import { cookies } from 'next/headers'
import { serverApiJson } from '@/lib/server-api'
import { ACCESS_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE, cookieOptions } from '@/lib/jwt'

/**
 * Current user from Express GET /api/auth/me (cookie-forwarded).
 * Returns null if missing/invalid/revoked.
 */
export async function getCurrentUser() {
  try {
    const user = await serverApiJson('/api/auth/me')
    if (!user?.id) return null
    return user
  } catch {
    return null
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

export function isStaffAdmin(profile) {
  return !!(profile?.is_superadmin || profile?.is_admin)
}

export function homePathForProfile(profile) {
  if (isStaffAdmin(profile)) return '/admin'
  if (profile?.role === 'carrier') return '/dashboard/carrier'
  return '/dashboard'
}

/** Cookie helpers kept for any residual server code; auth mutations live on Express. */
export async function clearAuthCookies(cookieStore) {
  cookieStore.set(ACCESS_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
  cookieStore.set(REFRESH_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
  cookieStore.set(REMEMBER_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
}

export function readRememberPreference(cookieStore) {
  return cookieStore.get(REMEMBER_COOKIE)?.value !== '0'
}

export async function getCookieStore() {
  return cookies()
}
