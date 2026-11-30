import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/require-admin'
import { revokeAllSessions } from '@/lib/auth'
import { upsertAccountFlags } from '@/lib/account-flags'
import { getDb } from '@/lib/db'

export async function POST(req, { params }) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  const { id } = await params
  const { is_active, reason } = await req.json()

  if (typeof is_active !== 'boolean') {
    return NextResponse.json({ error: 'is_active required' }, { status: 400 })
  }

  if (id === gate.user.id && is_active === false) {
    return NextResponse.json(
      { error: 'You cannot deactivate your own account' },
      { status: 400 },
    )
  }

  const db = getDb()
  const { data: target } = await db
    .from('profiles')
    .select('id, is_superadmin')
    .eq('id', id)
    .maybeSingle()

  if (target?.is_superadmin && !gate.profile?.is_superadmin) {
    return NextResponse.json(
      { error: 'Cannot deactivate the platform owner' },
      { status: 403 },
    )
  }

  if (target?.is_superadmin && is_active === false) {
    return NextResponse.json(
      { error: 'Superadmin accounts cannot be deactivated' },
      { status: 400 },
    )
  }

  await upsertAccountFlags(id, {
    is_active,
    deactivated_at: is_active ? null : new Date().toISOString(),
    deactivated_reason: is_active ? null : String(reason || '').trim() || null,
  })

  if (!is_active) {
    await revokeAllSessions(id)
  }

  return NextResponse.json({ success: true })
}
