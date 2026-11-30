import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  getProfileByEmail,
  issueSession,
  setAuthCookies,
  verifyPassword,
  homePathForProfile,
} from '@/lib/auth'
import { getAccountFlags } from '@/lib/account-flags'
import { issueOtp, OTP_PURPOSE } from '@/lib/otp'
import { trySendEmail } from '@/lib/email'
import { otpEmail } from '@/lib/email-templates'
import { rateLimit, clientIp } from '@/lib/rate-limit'

export async function POST(req) {
  try {
    const body = await req.json()
    const { email, password } = body
    const remember = !(body.rememberMe === false || body.remember === false)
    const ip = clientIp(req)
    const rl = rateLimit(`login:${ip}:${String(email || '').toLowerCase()}`, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
    })
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 },
      )
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 },
      )
    }

    const profile = await getProfileByEmail(email)
    if (!profile || !(await verifyPassword(password, profile.password_hash))) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 },
      )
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

    if (!profile.email_verified_at) {
      try {
        const { code } = await issueOtp(
          profile.email,
          OTP_PURPOSE.VERIFY_OTP,
        )
        await trySendEmail(
          {
            to: profile.email,
            subject: 'Verify your Moving Easy email',
            html: otpEmail({
              code,
              purpose: OTP_PURPOSE.VERIFY_OTP,
              firstName: profile.first_name,
            }),
          },
          'VERIFY_OTP_LOGIN',
        )
      } catch (err) {
        console.error('[auth/login] resend OTP failed', err.message)
      }
      return NextResponse.json(
        {
          error: 'Email not verified',
          code: 'EMAIL_NOT_VERIFIED',
          email: profile.email,
          redirect: `/verify-email?email=${encodeURIComponent(profile.email)}`,
        },
        { status: 403 },
      )
    }

    const { accessToken, refreshToken } = await issueSession(profile, {
      userAgent: req.headers.get('user-agent'),
      ip,
      remember,
    })

    const cookieStore = await cookies()
    await setAuthCookies(cookieStore, { accessToken, refreshToken, remember })

    try {
      const { writeAudit } = await import('@/lib/plugins/audit')
      await writeAudit({
        action: 'login',
        collection: 'profiles',
        documentId: profile.id,
        documentNumericId: profile.numericId ?? null,
        actorId: profile.id,
        actorRole: profile.role || 'customer',
        meta: { ip, remember },
      })
    } catch {
      /* non-fatal */
    }

    let home = homePathForProfile(profile)
    if (flags.must_change_password) {
      home = '/set-password'
    }

    return NextResponse.json({
      success: true,
      home,
      must_change_password: flags.must_change_password,
      user: {
        id: profile.id,
        email: profile.email,
        role: profile.role,
        is_admin: profile.is_admin,
        first_name: profile.first_name,
      },
    })
  } catch (err) {
    console.error('[auth/login]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
