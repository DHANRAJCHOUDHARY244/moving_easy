import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const ACCESS_COOKIE = 'me_access'
const REFRESH_COOKIE = 'me_refresh'

function accessSecret() {
  const s = process.env.JWT_ACCESS_SECRET
  if (!s) return null
  return new TextEncoder().encode(s)
}

async function readAccess(request) {
  const token = request.cookies.get(ACCESS_COOKIE)?.value
  const secret = accessSecret()
  if (!token || !secret) return null
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] })
    if (payload.purpose !== undefined) return null
    return {
      userId: payload.sub,
      role: payload.role || 'customer',
      isAdmin: !!payload.is_admin,
      tokenVersion: payload.tv ?? 0,
      mustChangePassword: !!payload.mcp,
      carrierStatus: payload.cst || null,
    }
  } catch {
    return null
  }
}

function homeFor(claims) {
  if (claims?.isAdmin) return '/admin'
  if (claims?.role === 'carrier') return '/dashboard/carrier'
  return '/dashboard'
}

export async function middleware(request) {
  const path = request.nextUrl.pathname
  let response = NextResponse.next({ request })

  const claims = await readAccess(request)
  const hasRefresh = !!request.cookies.get(REFRESH_COOKIE)?.value

  // Force password change before any dashboard/admin
  if (
    claims?.mustChangePassword &&
    path !== '/set-password' &&
    (path.startsWith('/dashboard') || path.startsWith('/admin'))
  ) {
    return NextResponse.redirect(new URL('/set-password', request.url))
  }

  if (!claims && path.startsWith('/dashboard')) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', path)
    if (hasRefresh) loginUrl.searchParams.set('refresh', '1')
    return NextResponse.redirect(loginUrl)
  }

  if (!claims && path === '/set-password') {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', '/set-password')
    if (hasRefresh) loginUrl.searchParams.set('refresh', '1')
    return NextResponse.redirect(loginUrl)
  }

  if (!claims && path.startsWith('/carrier-register')) {
    // optional: allow public carrier register without auth
  }

  if (path.startsWith('/admin')) {
    if (path === '/admin/login' || path.startsWith('/admin/login/')) {
      const loginUrl = new URL('/login', request.url)
      const redirect = request.nextUrl.searchParams.get('redirect')
      loginUrl.searchParams.set(
        'redirect',
        redirect?.startsWith('/admin') ? redirect : '/admin',
      )
      return NextResponse.redirect(loginUrl)
    }

    if (!claims) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', path)
      if (hasRefresh) loginUrl.searchParams.set('refresh', '1')
      return NextResponse.redirect(loginUrl)
    }

    // Edge can only see JWT claims; Express /admin APIs + admin layout
    // re-check is_admin / is_active from Mongo on every request.
    if (!claims.isAdmin) {
      return NextResponse.redirect(new URL(homeFor(claims), request.url))
    }
  }

  if (claims && path.startsWith('/dashboard')) {
    const home = homeFor(claims)
    const isAccount =
      path === '/dashboard/account' || path.startsWith('/dashboard/account/')

    // Admins share /dashboard/account as their personal profile hub
    if (claims.isAdmin && !isAccount) {
      return NextResponse.redirect(new URL('/admin', request.url))
    }

    if (path.startsWith('/dashboard/carrier')) {
      if (claims.role !== 'carrier') {
        return NextResponse.redirect(new URL(home, request.url))
      }
      // Do NOT gate on JWT carrierStatus (cst) — it goes stale after admin
      // approve/reject. Pages + APIs enforce application_status from DB.
    } else if (!isAccount && claims.role === 'carrier') {
      return NextResponse.redirect(new URL('/dashboard/carrier', request.url))
    }
  }

  response.headers.set('x-pathname', path)
  return response
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/set-password',
  ],
}
