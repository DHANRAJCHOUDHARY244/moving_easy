import { connectMongo } from '@/lib/mongo'
import { from } from '@/lib/db-query'
import { acceptQuote } from '@/lib/services/quotes'
import { creditWalletTopup } from '@/lib/services/wallet'
import { completeBookingRpc, cancelBookingRpc } from '@/lib/services/bookings'
import {
  adminReviewDocument,
  adminReviewInsurance,
} from '@/lib/services/admin-review'

function rpcError(message) {
  return { message, code: message }
}

/**
 * Privileged MongoDB access:
 *   getDb().from('profiles').select(...).eq(...).maybeSingle()
 *   getDb().rpc('accept_quote', { ... })
 */
export function getDb() {
  return {
    from,
    async rpc(fn, params = {}) {
      await connectMongo()
      try {
        if (fn === 'accept_quote') {
          const data = await acceptQuote({
            quoteId: params.p_quote_id,
            jobId: params.p_job_id,
            customerId: params.p_customer_id,
            feeRate: params.p_fee_rate ?? 0.18,
          })
          return { data: [data], error: null }
        }
        if (fn === 'credit_wallet_topup') {
          const credited = await creditWalletTopup(
            params.p_carrier_id,
            params.p_amount,
            params.p_payment_intent,
          )
          return { data: credited, error: null }
        }
        if (fn === 'complete_booking') {
          const data = await completeBookingRpc({
            bookingId: params.p_booking_id,
            userId: params.p_user_id,
            actor: params.p_actor,
          })
          return { data: [data], error: null }
        }
        if (fn === 'cancel_booking') {
          const data = await cancelBookingRpc({
            bookingId: params.p_booking_id,
            userId: params.p_user_id,
            actor: params.p_actor,
            reason: params.p_reason,
            reopen: params.p_reopen,
          })
          return { data: [data], error: null }
        }
        if (fn === 'admin_review_document') {
          await adminReviewDocument(
            params.p_document_id,
            params.p_status,
            params.p_reviewed_at,
          )
          return { data: null, error: null }
        }
        if (fn === 'admin_review_insurance') {
          await adminReviewInsurance(
            params.p_insurance_id,
            params.p_status,
            params.p_reviewed_at,
          )
          return { data: null, error: null }
        }
        return {
          data: null,
          error: rpcError(`Unknown RPC: ${fn}`),
        }
      } catch (err) {
        return {
          data: null,
          error: rpcError(err.message || String(err)),
        }
      }
    },
  }
}

/** Async alias used by former server helpers — same as getDb(). */
export async function createClient() {
  return getDb()
}

/** Alias for privileged DB access (Mongo). */
export function createServiceClient() {
  return getDb()
}

/** Alias kept for gradual call-site renames. */
export const supabaseAdmin = getDb()

export { connectMongo }
