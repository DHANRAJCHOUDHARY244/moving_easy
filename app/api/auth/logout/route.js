import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  clearAuthCookies,
  revokeRefreshJti,
} from '@/lib/auth'
import { REFRESH_COOKIE, verifyRefreshToken } from '@/lib/jwt'

export async function POST() {
  try {
    const cookieStore = await cookies()
    const refresh = cookieStore.get(REFRESH_COOKIE)?.value
    if (refresh) {
      try {
        const payload = await verifyRefreshToken(refresh)
        await revokeRefreshJti(payload.jti)
      } catch {
        // ignore invalid refresh
      }
    }
    await clearAuthCookies(cookieStore)
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[auth/logout]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
