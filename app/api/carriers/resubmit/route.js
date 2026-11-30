import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'
import {
  getCarrierReviewMeta,
  upsertCarrierReviewMeta,
} from '@/lib/account-flags'
import { trySendEmail } from '@/lib/email'
import { carrierResubmittedForAdmin } from '@/lib/email-templates'

export async function POST() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'carrier') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const { data: carrier } = await db
    .from('carrier_profiles')
    .select('id, public_name, application_status')
    .eq('id', user.id)
    .maybeSingle()

  if (!carrier) {
    return NextResponse.json({ error: 'Carrier profile not found' }, { status: 404 })
  }
  if (carrier.application_status !== 'rejected') {
    return NextResponse.json(
      { error: 'Only rejected applications can be resubmitted' },
      { status: 400 },
    )
  }

  const { loadChecklist } = await import('@/lib/carrier-profile')
  const checklist = await loadChecklist(user.id)
  if (!checklist.complete) {
    return NextResponse.json(
      {
        error:
          'Complete your profile first — upload all documents and finish every checklist step.',
        missing: checklist.missing.map((i) => i.label),
        code: 'PROFILE_INCOMPLETE',
      },
      { status: 400 },
    )
  }

  const { error } = await db
    .from('carrier_profiles')
    .update({ application_status: 'pending' })
    .eq('id', user.id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  await upsertCarrierReviewMeta(user.id, {
    rejection_reason: null,
    resubmitted_at: new Date().toISOString(),
  })

  if (process.env.ADMIN_EMAIL) {
    await trySendEmail(
      {
        to: process.env.ADMIN_EMAIL,
        ...carrierResubmittedForAdmin({
          name: carrier.public_name,
          email: user.email,
          carrierId: user.id,
        }),
      },
      'carrier/resubmit',
    )
  }

  return NextResponse.json({ success: true })
}
