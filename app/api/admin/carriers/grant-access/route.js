import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/db'
import { sendEmail } from '@/lib/email'
import { carrierApproved } from '@/lib/email-templates'
import { loadChecklist } from '@/lib/carrier-profile'
import { serverError } from '@/lib/api-errors'
import { requireAdminApi } from '@/lib/require-admin'

export async function POST(req) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  try {
    const { carrierId } = await req.json()

    const supabase = createServiceClient()

    const { data: carrier } = await supabase
      .from('carrier_profiles')
      .select('id, public_name')
      .eq('id', carrierId)
      .single()

    if (!carrier) {
      return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })
    }

    const checklist = await loadChecklist(carrierId)
    if (!checklist.complete) {
      return NextResponse.json(
        {
          error:
            'Carrier profile is incomplete. Ask them to upload all documents and finish every checklist step before approval.',
          missing: checklist.missing.map((i) => i.label),
          code: 'PROFILE_INCOMPLETE',
        },
        { status: 400 },
      )
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('email')
      .eq('id', carrierId)
      .maybeSingle()
    const email = profileRow?.email || null

    // Update status
    const { error } = await supabase
      .from('carrier_profiles')
      .update({ application_status: 'active' })
      .eq('id', carrierId)

    if (error) {
      return serverError('admin/carriers/grant-access', error)
    }

    const { upsertCarrierReviewMeta } = await import('@/lib/account-flags')
    await upsertCarrierReviewMeta(carrierId, { rejection_reason: null })

    // Send email notification
    if (email) {
      try {
        await sendEmail({
          to: email,
          ...carrierApproved({
            name: carrier.public_name,
            missingSteps: [],
          }),
        })
      } catch (emailErr) {
        console.error('[grant-access] Email failed:', emailErr)
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    return serverError('admin/carriers/grant-access', err)
  }
}
