import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/db'
import { requireAdminApi } from '@/lib/require-admin'
import { trySendEmail } from '@/lib/email'
import { carrierApproved, carrierRejected } from '@/lib/email-templates'
import { getUserContact } from '@/lib/users'
import { loadChecklist } from '@/lib/carrier-profile'
import { serverError } from '@/lib/api-errors'

export async function POST(req) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  try {
    const { carrierId, status, reason } = await req.json()

    if (!['active', 'rejected', 'pending'].includes(status))
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    if (status === 'rejected' && !String(reason || '').trim()) {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
        { status: 400 },
      )
    }

    const supabase = createServiceClient()
    const { upsertCarrierReviewMeta } = await import('@/lib/account-flags')

    const { data: before } = await supabase
      .from('carrier_profiles')
      .select('public_name, application_status')
      .eq('id', carrierId)
      .single()

    if (!before) return NextResponse.json({ error: 'Carrier not found' }, { status: 404 })

    if (status === 'active') {
      const checklist = await loadChecklist(carrierId)
      if (!checklist.complete) {
        return NextResponse.json(
          {
            error:
              'Cannot activate: profile incomplete. Carrier must upload all documents and finish checklist steps.',
            missing: checklist.missing.map((i) => i.label),
            code: 'PROFILE_INCOMPLETE',
          },
          { status: 400 },
        )
      }
    }

    const { error } = await supabase
      .from('carrier_profiles')
      .update({ application_status: status })
      .eq('id', carrierId)

    if (error) return serverError('admin/carriers/update-status', error)

    if (status === 'rejected') {
      await upsertCarrierReviewMeta(carrierId, {
        rejection_reason: String(reason).trim(),
      })
    } else if (status === 'active' || status === 'pending') {
      await upsertCarrierReviewMeta(carrierId, { rejection_reason: null })
    }

    // Email only on an actual change into approved / rejected
    if (before.application_status !== status && status !== 'pending') {
      const contact = await getUserContact(carrierId)
      if (contact) {
        const name = before.public_name || contact.firstName
        await trySendEmail(
          {
            to: contact.email,
            ...(status === 'active'
              ? carrierApproved({
                  name,
                  missingSteps: (await loadChecklist(carrierId)).missing.map((i) => i.label),
                })
              : carrierRejected({ name, reason: String(reason || '').trim() })),
          },
          'admin/update-status',
        )
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    return serverError('admin/carriers/update-status', err)
  }
}
