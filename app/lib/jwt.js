import { SignJWT, jwtVerify } from 'jose'
import { createHash, randomUUID } from 'crypto'

export const ACCESS_COOKIE = 'me_access'
export const REFRESH_COOKIE = 'me_refresh'
export const REMEMBER_COOKIE = 'me_remember'
export const RESET_COOKIE = 'me_pw_reset'

export const ACCESS_TTL_SEC = 5 * 60 // 5 minutes
/** Persistent “Remember me” refresh lifetime */
export const REFRESH_TTL_SEC = 30 * 24 * 60 * 60 // 30 days
/** Browser-session sign-in (no Remember me) */
export const REFRESH_SESSION_TTL_SEC = 12 * 60 * 60 // 12 hours
/** Forgot-password step cookie after OTP */
export const RESET_TTL_SEC = 15 * 60 // 15 minutes

function accessSecret() {
  const s = process.env.JWT_ACCESS_SECRET
  if (!s) throw new Error('JWT_ACCESS_SECRET is not set')
  return new TextEncoder().encode(s)
}

function refreshSecret() {
  const s = process.env.JWT_REFRESH_SECRET
  if (!s) throw new Error('JWT_REFRESH_SECRET is not set')
  return new TextEncoder().encode(s)
}

export function hashJti(jti) {
  return createHash('sha256').update(jti).digest('hex')
}

export async function signAccessToken({
  userId,
  role,
  isAdmin,
  tokenVersion,
  mustChangePassword = false,
  carrierStatus = null,
}) {
  const jti = randomUUID()
  const token = await new SignJWT({
    role: role || 'customer',
    is_admin: !!isAdmin,
    tv: tokenVersion ?? 0,
    mcp: !!mustChangePassword,
    cst: carrierStatus || null,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SEC}s`)
    .sign(accessSecret())
  return { token, jti }
}

export async function signRefreshToken({
  userId,
  ttlSec = REFRESH_TTL_SEC,
}) {
  const jti = randomUUID()
  const token = await new SignJWT({ rm: ttlSec >= REFRESH_TTL_SEC ? 1 : 0 })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${ttlSec}s`)
    .sign(refreshSecret())
  return { token, jti, ttlSec }
}

export async function verifyAccessToken(token) {
  const { payload } = await jwtVerify(token, accessSecret(), {
    algorithms: ['HS256'],
  })
  return {
    userId: payload.sub,
    role: payload.role || 'customer',
    isAdmin: !!payload.is_admin,
    tokenVersion: payload.tv ?? 0,
    mustChangePassword: !!payload.mcp,
    carrierStatus: payload.cst || null,
    jti: payload.jti,
  }
}

export async function verifyRefreshToken(token) {
  const { payload } = await jwtVerify(token, refreshSecret(), {
    algorithms: ['HS256'],
  })
  return {
    userId: payload.sub,
    jti: payload.jti,
    // Legacy tokens without `rm` stay treated as remembered
    remember: payload.rm === undefined ? true : payload.rm === 1 || payload.rm === true,
  }
}

/** Edge-safe verify (pass secrets as Uint8Array from env at call site if needed) */
export async function verifyAccessTokenEdge(token, secretBytes) {
  const { payload } = await jwtVerify(token, secretBytes, {
    algorithms: ['HS256'],
  })
  return {
    userId: payload.sub,
    role: payload.role || 'customer',
    isAdmin: !!payload.is_admin,
    tokenVersion: payload.tv ?? 0,
    mustChangePassword: !!payload.mcp,
    carrierStatus: payload.cst || null,
    jti: payload.jti,
  }
}

export function cookieOptions(maxAgeSec, { session = false } = {}) {
  const opts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  }
  // Session cookies (no maxAge) die when the browser closes
  if (!session && typeof maxAgeSec === 'number') {
    opts.maxAge = maxAgeSec
  }
  return opts
}

export async function signPasswordResetToken({ userId, email }) {
  const token = await new SignJWT({
    purpose: 'password_reset',
    email: String(email || '').trim().toLowerCase(),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${RESET_TTL_SEC}s`)
    .sign(accessSecret())
  return token
}

export async function verifyPasswordResetToken(token) {
  const { payload } = await jwtVerify(token, accessSecret(), {
    algorithms: ['HS256'],
  })
  if (payload.purpose !== 'password_reset') {
    throw new Error('Invalid reset token')
  }
  return {
    userId: payload.sub,
    email: String(payload.email || '').trim().toLowerCase(),
  }
}
