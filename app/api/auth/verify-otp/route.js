import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDb } from '@/lib/db'
import {
  getProfileByEmail,
  homePathForProfile,
  issueSession,
  setAuthCookies,
} from '@/lib/auth'
import { getAccountFlags } from '@/lib/account-flags'
import { OTP_PURPOSE, verifyOtp } from '@/lib/otp'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import {
  RESET_COOKIE,
  RESET_TTL_SEC,
  cookieOptions,
  signPasswordResetToken,
} from '@/lib/jwt'

export async function POST(req) {
  try {
    const { email, otp, purpose } = await req.json()
    const normalized = String(email || '')
      .trim()
      .toLowerCase()
    const ip = clientIp(req)
    const rl = rateLimit(`otp:${ip}:${normalized}`, { limit: 10 })
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 },
      )
    }

    if (
      purpose !== OTP_PURPOSE.VERIFY_OTP &&
      purpose !== OTP_PURPOSE.FORGOT_PASSWORD_OTP
    ) {
      return NextResponse.json({ error: 'Invalid purpose' }, { status: 400 })
    }

    const result = await verifyOtp(normalized, purpose, String(otp || ''))
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    if (purpose === OTP_PURPOSE.VERIFY_OTP) {
      const db = getDb()
      await db
        .from('profiles')
        .update({ email_verified_at: new Date().toISOString() })
        .eq('email', normalized)

      const profile = await getProfileByEmail(normalized)
      if (!profile) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }

      const flags = await getAccountFlags(profile.id)
      if (!flags.is_active) {
        return NextResponse.json(
          {
            error: 'Account deactivated',
            code: 'ACCOUNT_DEACTIVATED',
            reason: flags.deactivated_reason || null,
          },
          { status: 403 },
        )
      }

      // Bootstrap empty carrier profile after verify
      if (profile.role === 'carrier') {
        const { data: existing } = await db
          .from('carrier_profiles')
          .select('id')
          .eq('id', profile.id)
          .maybeSingle()
        if (!existing) {
          const publicName =
            [profile.first_name, profile.last_name].filter(Boolean).join(' ') ||
            profile.email.split('@')[0]
          await db.from('carrier_profiles').insert({
            id: profile.id,
            public_name: publicName,
            application_status: 'pending',
            slug: `${publicName
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .replace(/\s+/g, '-')
              .slice(0, 40)}-${profile.id.slice(-4)}`,
          })
        }
      }

      const { accessToken, refreshToken } = await issueSession(profile, {
        userAgent: req.headers.get('user-agent'),
        ip,
      })
      const cookieStore = await cookies()
      await setAuthCookies(cookieStore, { accessToken, refreshToken })

      let home = homePathForProfile(profile)
      if (profile.role === 'carrier') home = '/dashboard/carrier/settings'

      return NextResponse.json({
        success: true,
        purpose,
        home,
        bootstrapCarrier: profile.role === 'carrier',
      })
    }

    // FORGOT_PASSWORD_OTP — set short-lived httpOnly reset cookie (not client flag)
    const profile = await getProfileByEmail(normalized)
    if (!profile) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    const resetToken = await signPasswordResetToken({
      userId: profile.id,
      email: normalized,
    })
    const cookieStore = await cookies()
    cookieStore.set(
      RESET_COOKIE,
      resetToken,
      cookieOptions(RESET_TTL_SEC),
    )

    return NextResponse.json({
      success: true,
      purpose,
      resetAllowed: true,
      email: normalized,
    })
  } catch (err) {
    console.error('[auth/verify-otp]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
