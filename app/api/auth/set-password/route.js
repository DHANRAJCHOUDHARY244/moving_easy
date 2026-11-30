import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  clearAuthCookies,
  getCurrentUser,
  hashPassword,
  homePathForProfile,
  issueSession,
  revokeAllSessions,
  setAuthCookies,
  getProfileById,
} from '@/lib/auth'
import { upsertAccountFlags } from '@/lib/account-flags'
import { resetPasswordSchema } from '@/lib/validations/auth'
import { getDb } from '@/lib/db'
import { clientIp } from '@/lib/rate-limit'

export async function POST(req) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const parsed = resetPasswordSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid password' },
        { status: 400 },
      )
    }

    const password_hash = await hashPassword(parsed.data.password)
    const db = getDb()
    const { error } = await db
      .from('profiles')
      .update({ password_hash })
      .eq('id', user.id)
    if (error) throw error

    await upsertAccountFlags(user.id, { must_change_password: false })
    await revokeAllSessions(user.id)

    const profile = await getProfileById(user.id)
    const { accessToken, refreshToken } = await issueSession(profile, {
      userAgent: req.headers.get('user-agent'),
      ip: clientIp(req),
    })
    const cookieStore = await cookies()
    await clearAuthCookies(cookieStore)
    await setAuthCookies(cookieStore, { accessToken, refreshToken })

    return NextResponse.json({
      success: true,
      home: homePathForProfile(profile),
    })
  } catch (err) {
    console.error('[auth/set-password]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
