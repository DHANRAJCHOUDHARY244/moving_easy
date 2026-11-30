import mongoose from 'mongoose'
import { connectMongo } from '@/lib/mongo'
import { Job } from '@/models/Job'
import { Quote } from '@/models/Quote'
import { Booking } from '@/models/Booking'
import { CarrierProfile } from '@/models/CarrierProfile'
import { WalletTransaction } from '@/models/WalletTransaction'
import { toObjectId, toRow } from '@/lib/plugins/serialize'
import { writeAudit } from '@/lib/plugins/audit'
import { platformFee } from '@/lib/quotes'

function rpcError(message) {
  const err = new Error(message)
  err.code = message
  return err
}

/**
 * Atomic accept_quote — mirrors Postgres RPC.
 * @returns {{ booking_id, carrier_id, price, fee }}
 */
export async function acceptQuote({
  quoteId,
  jobId,
  customerId,
  feeRate = 0.18,
}) {
  await connectMongo()
  const session = await mongoose.startSession()
  try {
    let result = null
    await session.withTransaction(async () => {
      const job = await Job.findById(toObjectId(jobId)).session(session)
      if (!job || String(job.customer_id) !== String(customerId)) {
        throw rpcError('JOB_NOT_FOUND')
      }
      if (!['open', 'quoted'].includes(job.status)) {
        throw rpcError('JOB_NOT_AVAILABLE')
      }

      const quote = await Quote.findOne({
        _id: toObjectId(quoteId),
        job_id: toObjectId(jobId),
      }).session(session)
      if (!quote) throw rpcError('QUOTE_NOT_FOUND')
      if (quote.status !== 'pending') throw rpcError('QUOTE_NOT_AVAILABLE')
      if (quote.expires_at && new Date(quote.expires_at).getTime() <= Date.now()) {
        throw rpcError('QUOTE_EXPIRED')
      }

      const fee = platformFee(quote.price, feeRate)

      const carrier = await CarrierProfile.findById(quote.carrier_id).session(
        session,
      )
      if (!carrier) throw rpcError('QUOTE_NOT_FOUND')
      const balance = Math.round(Number(carrier.wallet_balance || 0) * 100) / 100
      if (balance < fee) {
        throw rpcError('INSUFFICIENT_WALLET')
      }

      quote.status = 'accepted'
      await quote.save({ session })

      await Quote.updateMany(
        {
          job_id: toObjectId(jobId),
          _id: { $ne: quote._id },
          status: 'pending',
        },
        { $set: { status: 'rejected' } },
        { session },
      )

      job.status = 'booked'
      await job.save({ session })

      const [booking] = await Booking.create(
        [
          {
            job_id: job._id,
            quote_id: quote._id,
            customer_id: toObjectId(customerId),
            carrier_id: quote.carrier_id,
            status: 'confirmed',
          },
        ],
        { session },
      )

      const updatedCarrier = await CarrierProfile.findOneAndUpdate(
        {
          _id: quote.carrier_id,
          wallet_balance: { $gte: fee },
        },
        { $inc: { wallet_balance: -fee } },
        { session, returnDocument: 'after' },
      )
      if (!updatedCarrier) throw rpcError('INSUFFICIENT_WALLET')

      await WalletTransaction.create(
        [
          {
            carrier_id: quote.carrier_id,
            type: 'fee_deduction',
            amount: fee,
            description: `${Math.round(feeRate * 100)}% platform fee for job #${job.numericId ?? job._id}`,
            job_id: job._id,
            quote_id: quote._id,
          },
        ],
        { session },
      )

      result = {
        booking_id: String(booking._id),
        carrier_id: String(quote.carrier_id),
        price: Number(quote.price),
        fee,
        _auditBooking: booking,
      }
    })
    if (result?._auditBooking) {
      const booking = result._auditBooking
      delete result._auditBooking
      void writeAudit({
        action: 'status_change',
        collection: 'bookings',
        documentId: booking._id,
        documentNumericId: booking.numericId,
        after: toRow(booking),
        meta: { rpc: 'accept_quote', fee: result.fee, price: result.price },
      })
    }
    return result
  } finally {
    session.endSession()
  }
}
