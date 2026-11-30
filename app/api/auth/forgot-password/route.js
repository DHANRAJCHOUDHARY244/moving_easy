import { NextResponse } from 'next/server'
import { getProfileByEmail } from '@/lib/auth'
import { issueOtp, OTP_PURPOSE } from '@/lib/otp'
import { trySendEmail } from '@/lib/email'
import { otpEmail } from '@/lib/email-templates'
import { rateLimit, clientIp } from '@/lib/rate-limit'

export async function POST(req) {
  try {
    const { email } = await req.json()
    const normalized = String(email || '')
      .trim()
      .toLowerCase()
    const ip = clientIp(req)
    const rl = rateLimit(`forgot:${ip}:${normalized}`, { limit: 5 })
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 },
      )
    }

    // Always same response — no email enumeration
    const okBody = {
      success: true,
      message: 'If that email exists, we sent a code.',
    }

    if (!normalized) return NextResponse.json(okBody)

    const profile = await getProfileByEmail(normalized)
    if (!profile) return NextResponse.json(okBody)

    const { code } = await issueOtp(
      normalized,
      OTP_PURPOSE.FORGOT_PASSWORD_OTP,
    )
    await trySendEmail(
      {
        to: normalized,
        subject: 'Your Moving Easy password reset code',
        html: otpEmail({
          code,
          purpose: OTP_PURPOSE.FORGOT_PASSWORD_OTP,
          firstName: profile.first_name,
        }),
      },
      'FORGOT_PASSWORD_OTP',
    )

    return NextResponse.json(okBody)
  } catch (err) {
    console.error('[auth/forgot-password]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
