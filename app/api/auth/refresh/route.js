import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  clearAuthCookies,
  readRememberPreference,
  refreshSession,
  setAuthCookies,
} from '@/lib/auth'
import { REFRESH_COOKIE } from '@/lib/jwt'
import { clientIp } from '@/lib/rate-limit'

export async function POST(req) {
  try {
    const cookieStore = await cookies()
    const refresh = cookieStore.get(REFRESH_COOKIE)?.value
    if (!refresh) {
      await clearAuthCookies(cookieStore)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const remember = readRememberPreference(cookieStore)
    const { accessToken, refreshToken } = await refreshSession(refresh, {
      userAgent: req.headers.get('user-agent'),
      ip: clientIp(req),
      remember,
    })
    await setAuthCookies(cookieStore, { accessToken, refreshToken, remember })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[auth/refresh]', err.message)
    try {
      const cookieStore = await cookies()
      await clearAuthCookies(cookieStore)
    } catch {
      /* ignore */
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
}
