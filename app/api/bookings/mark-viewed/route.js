import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'

export async function POST(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const { bookingIds } = await req.json()
  if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
    return NextResponse.json({ error: 'bookingIds required' }, { status: 400 })
  }

  const { error } = await supabase
    .from('bookings')
    .update({ viewed_by_carrier: true })
    .eq('carrier_id', user.id)
    .in('id', bookingIds)

  if (error) return serverError('bookings/mark-viewed', error)
  return NextResponse.json({ ok: true })
}
