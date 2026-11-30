import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'
import { notifyAdminIfReadyForReview } from '@/lib/notify-admin-ready'

export async function PATCH(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await req.json()
  const { public_name, profile_description, payment_methods } = body

  const { error } = await supabase
    .from('carrier_profiles')
    .update({ public_name, profile_description, payment_methods })
    .eq('id', user.id)

  if (error) return serverError('carriers/settings/profile', error)
  await notifyAdminIfReadyForReview(user.id)
  return NextResponse.json({ success: true })
}
