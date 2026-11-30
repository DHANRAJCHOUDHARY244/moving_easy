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
    const rl = rateLimit(`resend-verify:${ip}:${normalized}`, { limit: 5 })
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 },
      )
    }

    const ok = { success: true, message: 'If that email needs verification, we sent a code.' }
    if (!normalized) return NextResponse.json(ok)

    const profile = await getProfileByEmail(normalized)
    if (!profile || profile.email_verified_at) return NextResponse.json(ok)

    const { code } = await issueOtp(normalized, OTP_PURPOSE.VERIFY_OTP)
    await trySendEmail(
      {
        to: normalized,
        subject: 'Verify your Moving Easy email',
        html: otpEmail({
          code,
          purpose: OTP_PURPOSE.VERIFY_OTP,
          firstName: profile.first_name,
        }),
      },
      'VERIFY_OTP_RESEND',
    )
    return NextResponse.json(ok)
  } catch (err) {
    console.error('[auth/resend-verify]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
