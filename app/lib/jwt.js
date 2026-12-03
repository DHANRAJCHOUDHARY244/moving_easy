/** Cookie names + browser cookie option helpers (tokens are issued by Express). */

export const ACCESS_COOKIE = 'me_access'
export const REFRESH_COOKIE = 'me_refresh'
export const REMEMBER_COOKIE = 'me_remember'
export const RESET_COOKIE = 'me_pw_reset'

export const ACCESS_TTL_SEC = 5 * 60
export const REFRESH_TTL_SEC = 30 * 24 * 60 * 60
export const REFRESH_SESSION_TTL_SEC = 12 * 60 * 60
export const RESET_TTL_SEC = 15 * 60

export function cookieOptions(
  maxAgeSec,
  { session = false } = {},
) {
  const opts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  }
  if (!session && typeof maxAgeSec === 'number') {
    opts.maxAge = maxAgeSec
  }
  return opts
}
