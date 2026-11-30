import { supabaseAdmin } from '@/lib/db'
import { loadChecklist } from '@/lib/carrier-profile'
import { trySendEmail } from '@/lib/email'
import { carrierReadyForReview } from '@/lib/email-templates'
import { getUserContact } from '@/lib/users'
import { notifyStaffAdmins } from '@/lib/notifications'

/**
 * When a pending carrier finishes the profile checklist, email admin once.
 * Safe to call after any settings upload; no-ops if incomplete / already notified.
 * Requires migration 010 (`ready_for_review_notified_at`) for durable one-shot behaviour.
 */
export async function notifyAdminIfReadyForReview(carrierId) {
  if (!carrierId) return

  try {
    const { data: carrier } = await supabaseAdmin
      .from('carrier_profiles')
      .select('id, public_name, legal_company_name, application_status')
      .eq('id', carrierId)
      .maybeSingle()

    if (!carrier || carrier.application_status !== 'pending') return

    const checklist = await loadChecklist(carrierId)
    if (!checklist.complete) return

    const notifiedAt = new Date().toISOString()
    const { data: claimed, error: claimErr } = await supabaseAdmin
      .from('carrier_profiles')
      .update({ ready_for_review_notified_at: notifiedAt })
      .eq('id', carrierId)
      .eq('application_status', 'pending')
      .is('ready_for_review_notified_at', null)
      .select('id')

    if (claimErr) {
      // Column not applied yet — skip to avoid repeat spam until migration 010 runs
      console.warn(
        '[notifyAdminIfReadyForReview] claim update failed:',
        claimErr.message,
      )
      return
    }

    if (!claimed?.length) return // already notified

    const contact = await getUserContact(carrierId)
    const name = carrier.public_name || 'Carrier'
    await Promise.all([
      process.env.ADMIN_EMAIL
        ? trySendEmail(
            {
              to: process.env.ADMIN_EMAIL,
              ...carrierReadyForReview({
                name: carrier.public_name,
                company: carrier.legal_company_name,
                email: contact?.email,
                carrierId,
              }),
            },
            'carriers/ready-for-review',
          )
        : null,
      notifyStaffAdmins({
        type: 'carrier_ready',
        title: 'Carrier ready for review',
        content: `${name} finished their profile and is awaiting approval`,
        link: `/admin/carriers/${carrierId}`,
      }),
    ])
  } catch (err) {
    console.error('[notifyAdminIfReadyForReview]', err.message || err)
  }
}
