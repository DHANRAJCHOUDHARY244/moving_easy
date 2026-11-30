import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  clearAuthCookies,
  getProfileByEmail,
  hashPassword,
  revokeAllSessions,
} from '@/lib/auth'
import { getDb } from '@/lib/db'
import { RESET_COOKIE, cookieOptions, verifyPasswordResetToken } from '@/lib/jwt'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { resetPasswordSchema } from '@/lib/validations/auth'

export async function POST(req) {
  try {
    const body = await req.json()
    const { email, password, confirmPassword } = body
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword })
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid password' },
        { status: 400 },
      )
    }

    const normalized = String(email || '')
      .trim()
      .toLowerCase()
    const ip = clientIp(req)
    const rl = rateLimit(`reset:${ip}:${normalized}`, { limit: 5 })
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 },
      )
    }

    const cookieStore = await cookies()
    const resetToken = cookieStore.get(RESET_COOKIE)?.value
    if (!resetToken) {
      return NextResponse.json(
        { error: 'OTP verification required. Request a new code.' },
        { status: 400 },
      )
    }

    let claims
    try {
      claims = await verifyPasswordResetToken(resetToken)
    } catch {
      cookieStore.set(RESET_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
      return NextResponse.json(
        { error: 'Reset link expired. Verify your email code again.' },
        { status: 400 },
      )
    }

    if (claims.email !== normalized) {
      return NextResponse.json(
        { error: 'Email does not match the verified reset request.' },
        { status: 400 },
      )
    }

    const profile = await getProfileByEmail(normalized)
    if (!profile || profile.id !== claims.userId) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const password_hash = await hashPassword(parsed.data.password)
    const db = getDb()
    const { error } = await db
      .from('profiles')
      .update({ password_hash })
      .eq('id', profile.id)
    if (error) throw error

    await revokeAllSessions(profile.id)

    cookieStore.set(RESET_COOKIE, '', { ...cookieOptions(0), maxAge: 0 })
    await clearAuthCookies(cookieStore)

    return NextResponse.json({
      success: true,
      message: 'Password updated. Please sign in again.',
    })
  } catch (err) {
    console.error('[auth/reset-password]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
