import { NextResponse } from 'next/server'
import { getCurrentUser, homePathForProfile, isStaffAdmin } from '@/lib/auth'
import { getDb } from '@/lib/db'

/**
 * Ensure the current JWT user is an admin / superadmin (re-checked in DB).
 */
export async function requireAdminApi() {
  const session = await getCurrentUser()
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  const db = getDb()
  const { data: profile } = await db
    .from('profiles')
    .select('id, role, is_admin, is_superadmin, first_name')
    .eq('id', session.id)
    .maybeSingle()

  if (!isStaffAdmin(profile)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }

  return {
    ok: true,
    user: { id: session.id, email: session.email },
    profile: {
      ...profile,
      is_admin: true,
      is_superadmin: !!profile.is_superadmin,
    },
  }
}

export async function getAdminProfile() {
  const session = await getCurrentUser()
  if (!session) return null

  const db = getDb()
  const { data: profile } = await db
    .from('profiles')
    .select('id, role, is_admin, is_superadmin, first_name')
    .eq('id', session.id)
    .maybeSingle()

  if (!isStaffAdmin(profile)) return null
  return {
    user: { id: session.id, email: session.email },
    profile: {
      ...profile,
      is_admin: true,
      is_superadmin: !!profile.is_superadmin,
    },
  }
}

export { homePathForProfile }
