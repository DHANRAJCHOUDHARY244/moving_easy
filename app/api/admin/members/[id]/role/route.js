import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/require-admin'
import { getDb } from '@/lib/db'

export async function POST(req, { params }) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  const { id } = await params
  if (!id) {
    return NextResponse.json({ error: 'Missing member id' }, { status: 400 })
  }

  let body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { role, is_admin, is_superadmin } = body || {}
  const actorIsSuper = !!gate.profile?.is_superadmin

  if (role != null && !['customer', 'carrier'].includes(role)) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
  }

  if (
    role == null &&
    typeof is_admin !== 'boolean' &&
    typeof is_superadmin !== 'boolean'
  ) {
    return NextResponse.json(
      { error: 'Provide role and/or is_admin' },
      { status: 400 },
    )
  }

  const db = getDb()

  const { data: existingProfile, error: lookupError } = await db
    .from('profiles')
    .select(
      'id, role, is_admin, is_superadmin, first_name, last_name, email',
    )
    .eq('id', id)
    .maybeSingle()

  if (lookupError) {
    return NextResponse.json({ error: lookupError.message }, { status: 500 })
  }
  if (!existingProfile) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 })
  }

  // Only superadmin can change admin / superadmin flags
  if (
    (typeof is_admin === 'boolean' || typeof is_superadmin === 'boolean') &&
    !actorIsSuper
  ) {
    return NextResponse.json(
      { error: 'Only the platform owner can change admin privileges' },
      { status: 403 },
    )
  }

  // Nobody may strip the last superadmin / touch another superadmin unless they are superadmin
  if (existingProfile.is_superadmin && !actorIsSuper) {
    return NextResponse.json(
      { error: 'Cannot modify the platform owner' },
      { status: 403 },
    )
  }

  if (is_superadmin === false && id === gate.user.id) {
    return NextResponse.json(
      { error: 'You cannot remove your own superadmin access' },
      { status: 400 },
    )
  }

  if (is_admin === false && id === gate.user.id && !existingProfile.is_superadmin) {
    const { count } = await db
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_admin', true)
    if ((count ?? 0) <= 1) {
      return NextResponse.json(
        { error: 'Cannot remove the last admin' },
        { status: 400 },
      )
    }
  }

  if (is_superadmin === false) {
    const { count } = await db
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_superadmin', true)
    if ((count ?? 0) <= 1 && existingProfile.is_superadmin) {
      return NextResponse.json(
        { error: 'Cannot remove the last superadmin' },
        { status: 400 },
      )
    }
  }

  const patch = {}
  if (role) patch.role = role
  if (typeof is_admin === 'boolean') patch.is_admin = is_admin
  if (typeof is_superadmin === 'boolean') {
    patch.is_superadmin = is_superadmin
    if (is_superadmin) patch.is_admin = true
  }
  // Superadmin always keeps admin
  if (existingProfile.is_superadmin && patch.is_admin === false && patch.is_superadmin !== false) {
    patch.is_admin = true
  }

  const { error } = await db.from('profiles').update(patch).eq('id', id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (role === 'carrier') {
    const { data: existingCarrier } = await db
      .from('carrier_profiles')
      .select('id')
      .eq('id', id)
      .maybeSingle()
    if (!existingCarrier) {
      const publicName =
        [existingProfile.first_name, existingProfile.last_name]
          .filter(Boolean)
          .join(' ') ||
        existingProfile.email?.split('@')[0] ||
        'Carrier'
      const { error: insertError } = await db.from('carrier_profiles').insert({
        id,
        public_name: publicName,
        application_status: 'pending',
        slug: `carrier-${id.slice(-6)}`,
      })
      if (insertError) {
        return NextResponse.json(
          {
            error: `Role saved but carrier profile failed: ${insertError.message}`,
          },
          { status: 500 },
        )
      }
    }
  }

  return NextResponse.json({
    success: true,
    role: role || existingProfile.role,
    is_admin:
      typeof is_admin === 'boolean'
        ? is_admin
        : typeof is_superadmin === 'boolean' && is_superadmin
          ? true
          : existingProfile.is_admin,
    is_superadmin:
      typeof is_superadmin === 'boolean'
        ? is_superadmin
        : existingProfile.is_superadmin,
  })
}
