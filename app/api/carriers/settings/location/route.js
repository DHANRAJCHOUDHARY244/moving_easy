import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'

export async function PATCH(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await req.json()
  const { address_type, address_line1, address_line2, city, postcode, country } = body

  const { error } = await supabase
    .from('carrier_profiles')
    .update({ address_type, address_line1, address_line2, city, postcode, country })
    .eq('id', user.id)

  if (error) return serverError('carriers/settings/location', error)
  return NextResponse.json({ success: true })
}
