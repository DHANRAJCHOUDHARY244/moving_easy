import { NextResponse } from 'next/server'
import { cancelBooking, completeBooking } from '@/lib/bookings'
import { requireAdminApi } from '@/lib/require-admin'

// POST /api/admin/bookings/:id { action: 'complete' | 'cancel', reason, reopen }
export async function POST(req, { params }) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  const { id } = await params
  const { action, reason, reopen } = await req.json().catch(() => ({}))

  if (action === 'complete') return completeBooking({ bookingId: id, actor: 'admin' })
  if (action === 'cancel') {
    if (!String(reason ?? '').trim()) {
      return NextResponse.json({ error: 'Please give a reason for cancelling' }, { status: 400 })
    }
    return cancelBooking({ bookingId: id, actor: 'admin', reason, reopen })
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
