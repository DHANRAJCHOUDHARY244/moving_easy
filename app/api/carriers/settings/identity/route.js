import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import {
  getProfileById,
  hashPassword,
  issueSession,
  revokeAllSessions,
  setAuthCookies,
  readRememberPreference,
} from '@/lib/auth'
import { identitySchema } from '@/dashboard/carrier/settings/schemas'
import { serverError } from '@/lib/api-errors'
import { clientIp } from '@/lib/rate-limit'

export async function PATCH(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await req.json()

  const parsed = identitySchema.safeParse(body)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors
    return NextResponse.json(
      { error: 'Validation failed', fields: fieldErrors },
      { status: 400 },
    )
  }

  const {
    email,
    timezone,
    new_password,
    first_name,
    last_name,
    date_of_birth,
  } = parsed.data

  if (email && email.trim().toLowerCase() !== user.email?.toLowerCase()) {
    return NextResponse.json(
      {
        error:
          'Email cannot be changed here. Contact support if you need to update it.',
        code: 'EMAIL_CHANGE_BLOCKED',
      },
      { status: 400 },
    )
  }

  let passwordChanged = false
  if (new_password && new_password.length >= 8) {
    const password_hash = await hashPassword(new_password)
    const { error: pwErr } = await supabase
      .from('profiles')
      .update({ password_hash })
      .eq('id', user.id)
    if (pwErr) return serverError('carriers/settings/identity', pwErr)
    await revokeAllSessions(user.id)
    passwordChanged = true
  }

  const { error } = await supabase
    .from('carrier_profiles')
    .update({ timezone })
    .eq('id', user.id)

  if (error) return serverError('carriers/settings/identity', error)

  const profileUpdate = { timezone }
  if (first_name !== undefined) profileUpdate.first_name = first_name?.trim() || null
  if (last_name !== undefined) profileUpdate.last_name = last_name?.trim() || null
  if (date_of_birth !== undefined) {
    profileUpdate.date_of_birth = date_of_birth || null
  }

  const { error: profileErr } = await supabase
    .from('profiles')
    .update(profileUpdate)
    .eq('id', user.id)

  if (profileErr) return serverError('carriers/settings/identity', profileErr)

  // Re-issue session so password change does not leave the tab logged out
  if (passwordChanged) {
    const profile = await getProfileById(user.id)
    if (profile) {
      const cookieStore = await cookies()
      const remember = readRememberPreference(cookieStore)
      const { accessToken, refreshToken } = await issueSession(profile, {
        userAgent: req.headers.get('user-agent'),
        ip: clientIp(req),
        remember,
      })
      await setAuthCookies(cookieStore, {
        accessToken,
        refreshToken,
        remember,
      })
    }
  }

  return NextResponse.json({ success: true, passwordChanged })
}
