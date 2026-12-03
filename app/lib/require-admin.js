import { getCurrentUser, homePathForProfile, isStaffAdmin } from '@/lib/auth'
import { NextResponse } from 'next/server'

/**
 * Ensure the current JWT user is an admin / superadmin (via Express /api/auth/me).
 */
export async function requireAdminApi() {
  const session = await getCurrentUser()
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  if (!isStaffAdmin(session)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }

  return {
    ok: true,
    user: { id: session.id, email: session.email },
    profile: {
      id: session.id,
      role: session.role,
      is_admin: true,
      is_superadmin: !!session.is_superadmin,
      first_name: session.first_name,
    },
  }
}

export async function getAdminProfile() {
  const session = await getCurrentUser()
  if (!session || !isStaffAdmin(session)) return null
  return {
    user: { id: session.id, email: session.email },
    profile: {
      id: session.id,
      role: session.role,
      is_admin: true,
      is_superadmin: !!session.is_superadmin,
      first_name: session.first_name,
    },
  }
}

export { homePathForProfile }
