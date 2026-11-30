import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'
import { notifyAdminIfReadyForReview } from '@/lib/notify-admin-ready'

export async function POST(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await req.json()
  const { country_code, number, type } = body

  const { data, error } = await supabase
    .from('carrier_telephones')
    .insert({ carrier_id: user.id, country_code, number, type })
    .select()
    .single()

  if (error) return serverError('carriers/settings/telephone', error)
  await notifyAdminIfReadyForReview(user.id)
  return NextResponse.json({ data })
}
