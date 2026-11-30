import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { actorFor, completeBooking } from '@/lib/bookings'

// POST /api/bookings/:id/complete — the carrier or customer says the work is done
export async function POST(req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const actor = await actorFor(id, user.id)
  if (!actor) return NextResponse.json({ error: 'Booking not found' }, { status: 404 })

  return completeBooking({ bookingId: id, userId: user.id, actor })
}
