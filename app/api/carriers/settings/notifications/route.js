import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'

export async function PATCH(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await req.json()
  const { job_categories, email_frequency, updates_opt_in, operational_area } = body

  const { error } = await supabase
    .from('carrier_notification_preferences')
    .upsert({
      carrier_id: user.id,
      job_categories,
      email_frequency,
      updates_opt_in,
      operational_area,
      updated_at: new Date().toISOString(),
    })

  if (error) return serverError('carriers/settings/notifications', error)
  return NextResponse.json({ success: true })
}
