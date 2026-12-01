import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { getDb } from '@/lib/db'
import { getProfileByEmail, hashPassword } from '@/lib/auth'
import { issueOtp, OTP_PURPOSE } from '@/lib/otp'
import { trySendEmail } from '@/lib/email'
import { otpEmail } from '@/lib/email-templates'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import {
  carrierIdentitySchema,
  registerSchema,
} from '@/lib/validations/auth'

export async function POST(req) {
  try {
    const body = await req.json()
    const isCarrier = body?.role === 'carrier'
    const parsed = isCarrier
      ? carrierIdentitySchema.safeParse(body)
      : registerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid input' },
        { status: 400 },
      )
    }

    const ip = clientIp(req)
    const email = parsed.data.email.trim().toLowerCase()
    const rl = rateLimit(`register:${ip}:${email}`, { limit: 5 })
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 },
      )
    }

    const existing = await getProfileByEmail(email)
    if (existing?.password_hash) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 },
      )
    }

    const password_hash = await hashPassword(parsed.data.password)
    const db = getDb()
    // Profiles use Mongo ObjectIds (not UUIDs) — match existing seed data + FK refs.
    const id = existing?.id || new mongoose.Types.ObjectId().toString()
    const requestedRole = isCarrier ? 'carrier' : 'customer'
    const profileFields = {
      email,
      password_hash,
      first_name: parsed.data.first_name,
      phone: isCarrier ? null : parsed.data.phone,
      timezone: isCarrier
        ? body?.timezone ?? '(GMT+12:00) Auckland, Wellington'
        : parsed.data.timezone,
      last_name: parsed.data.last_name ?? body?.last_name ?? null,
      date_of_birth: parsed.data.date_of_birth ?? body?.date_of_birth ?? null,
    }

    if (existing) {
      const { error } = await db
        .from('profiles')
        .update({
          ...profileFields,
          role: existing.role || requestedRole,
        })
        .eq('id', existing.id)
      if (error) throw error
    } else {
      const { error } = await db.from('profiles').insert({
        id,
        ...profileFields,
        role: requestedRole,
        is_admin: false,
      })
      if (error) throw error
    }

    const { code } = await issueOtp(email, OTP_PURPOSE.VERIFY_OTP)
    await trySendEmail(
      {
        to: email,
        subject: 'Verify your Moving Easy email',
        html: otpEmail({
          code,
          purpose: OTP_PURPOSE.VERIFY_OTP,
          firstName: parsed.data.first_name,
        }),
      },
      'VERIFY_OTP',
    )

    return NextResponse.json({
      success: true,
      email,
      needsVerification: true,
    })
  } catch (err) {
    console.error('[auth/register]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
