import mongoose from 'mongoose'
import { connectMongo } from '@/lib/mongo'
import { CarrierProfile } from '@/models/CarrierProfile'
import { WalletTransaction } from '@/models/WalletTransaction'
import { toObjectId } from '@/lib/plugins/serialize'
import { writeAudit } from '@/lib/plugins/audit'

/**
 * Idempotent Stripe top-up. Returns true if credited, false if already recorded.
 */
export async function creditWalletTopup(carrierId, amount, paymentIntent) {
  await connectMongo()
  if (amount == null || Number(amount) <= 0) {
    throw new Error(`Invalid top-up amount: ${amount}`)
  }
  if (!paymentIntent) {
    throw new Error('Missing payment reference')
  }

  // Fast idempotency check — avoids txn retry storms on duplicate key
  const already = await WalletTransaction.findOne({
    stripe_payment_intent_id: paymentIntent,
  }).lean()
  if (already) return false

  const session = await mongoose.startSession()
  let createdTx = null
  try {
    await session.withTransaction(async () => {
      const again = await WalletTransaction.findOne({
        stripe_payment_intent_id: paymentIntent,
      })
        .session(session)
        .lean()
      if (again) return

      const [tx] = await WalletTransaction.create(
        [
          {
            carrier_id: toObjectId(carrierId),
            type: 'topup',
            amount: Number(amount),
            description: 'Wallet top-up via Stripe',
            stripe_payment_intent_id: paymentIntent,
          },
        ],
        { session },
      )
      const updated = await CarrierProfile.findByIdAndUpdate(
        toObjectId(carrierId),
        { $inc: { wallet_balance: Number(amount) } },
        { returnDocument: 'after', session },
      )
      if (!updated) {
        throw new Error(`Carrier not found: ${carrierId}`)
      }
      createdTx = tx
    })
  } catch (err) {
    if (err?.code === 11000) return false
    throw err
  } finally {
    session.endSession()
  }

  if (createdTx) {
    await writeAudit({
      action: 'create',
      collection: 'wallet_transactions',
      documentId: createdTx._id,
      documentNumericId: createdTx.numericId,
      after: { type: 'topup', amount: Number(amount), paymentIntent },
      actorRole: 'system',
      meta: { rpc: 'credit_wallet_topup' },
    })
    return true
  }

  return false
}
