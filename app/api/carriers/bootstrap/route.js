import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

/** Ensure authenticated carrier has a pending carrier_profiles row. */
export async function POST() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const { data: profile } = await db
    .from('profiles')
    .select('id, role, first_name, last_name, email')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || profile.role !== 'carrier') {
    return NextResponse.json({ error: 'Not a carrier' }, { status: 400 })
  }

  const { data: existing } = await db
    .from('carrier_profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()

  if (existing) {
    return NextResponse.json({ success: true, existed: true })
  }

  const publicName =
    [profile.first_name, profile.last_name].filter(Boolean).join(' ') ||
    profile.email.split('@')[0]
  const { error } = await db.from('carrier_profiles').insert({
    id: user.id,
    public_name: publicName,
    application_status: 'pending',
    slug: `${publicName
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 40)}-${user.id.slice(-4)}`,
  })
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, created: true })
}
