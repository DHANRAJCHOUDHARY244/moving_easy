import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { NextResponse } from 'next/server'
import { serverError } from '@/lib/api-errors'

export async function PATCH(req) {
  const user = await getAuthUser()
  const supabase = await createClient()

  if (!user) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
  }

  let body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const patch = {}
  if (typeof body.first_name === 'string') {
    patch.first_name = body.first_name.trim() || null
  }
  if (typeof body.last_name === 'string') {
    patch.last_name = body.last_name.trim() || null
  }
  if (typeof body.phone === 'string') {
    patch.phone = body.phone.trim() || null
  }
  if (typeof body.date_of_birth === 'string') {
    const dob = body.date_of_birth.trim()
    if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      return NextResponse.json({ error: 'Invalid date of birth' }, { status: 400 })
    }
    patch.date_of_birth = dob || null
  }
  if (typeof body.timezone === 'string') {
    patch.timezone = body.timezone.trim() || null
  }

  if (!Object.keys(patch).length) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', user.id)
    .select(
      'id, email, first_name, last_name, phone, role, is_admin, avatar_url, date_of_birth, timezone, email_verified_at',
    )
    .single()

  if (error) {
    return serverError('profile/update', error)
  }

  // Keep carrier timezone in sync when provided
  if (patch.timezone) {
    await supabase
      .from('carrier_profiles')
      .update({ timezone: patch.timezone })
      .eq('id', user.id)
  }

  return NextResponse.json({ success: true, profile: data })
}
