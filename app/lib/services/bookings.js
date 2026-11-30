import mongoose from 'mongoose'
import { connectMongo } from '@/lib/mongo'
import { Booking } from '@/models/Booking'
import { Job } from '@/models/Job'
import { Quote } from '@/models/Quote'
import { toObjectId, toRow } from '@/lib/plugins/serialize'
import { writeAudit } from '@/lib/plugins/audit'

function rpcError(message) {
  const err = new Error(message)
  err.code = message
  return err
}

export async function completeBookingRpc({ bookingId, userId, actor }) {
  await connectMongo()
  const session = await mongoose.startSession()
  try {
    let result = null
    await session.withTransaction(async () => {
      const booking = await Booking.findById(toObjectId(bookingId)).session(
        session,
      )
      if (!booking) throw rpcError('BOOKING_NOT_FOUND')
      if (booking.status !== 'confirmed') throw rpcError('BOOKING_NOT_ACTIVE')

      if (actor === 'carrier' && String(booking.carrier_id) !== String(userId)) {
        throw rpcError('FORBIDDEN')
      }
      if (actor === 'customer' && String(booking.customer_id) !== String(userId)) {
        throw rpcError('FORBIDDEN')
      }

      const before = toRow(booking)
      booking.status = 'completed'
      booking.completed_at = new Date()
      booking.completed_by = actor
      await booking.save({ session })

      await Job.findByIdAndUpdate(
        booking.job_id,
        { $set: { status: 'completed' } },
        { session },
      )

      result = {
        job_id: String(booking.job_id),
        customer_id: String(booking.customer_id),
        carrier_id: String(booking.carrier_id),
        _audit: {
          bookingId: booking._id,
          numericId: booking.numericId,
          before,
          after: toRow(booking),
          actor,
        },
      }
    })
    if (result?._audit) {
      const a = result._audit
      delete result._audit
      void writeAudit({
        action: 'status_change',
        collection: 'bookings',
        documentId: a.bookingId,
        documentNumericId: a.numericId,
        before: a.before,
        after: a.after,
        meta: { rpc: 'complete_booking', actor: a.actor },
      })
    }
    return result
  } finally {
    session.endSession()
  }
}

export async function cancelBookingRpc({
  bookingId,
  userId,
  actor,
  reason,
  reopen,
}) {
  await connectMongo()
  const session = await mongoose.startSession()
  try {
    let result = null
    await session.withTransaction(async () => {
      const booking = await Booking.findById(toObjectId(bookingId)).session(
        session,
      )
      if (!booking) throw rpcError('BOOKING_NOT_FOUND')
      if (booking.status !== 'confirmed') throw rpcError('BOOKING_NOT_ACTIVE')

      if (actor === 'carrier' && String(booking.carrier_id) !== String(userId)) {
        throw rpcError('FORBIDDEN')
      }
      if (actor === 'customer' && String(booking.customer_id) !== String(userId)) {
        throw rpcError('FORBIDDEN')
      }

      const shouldReopen = actor === 'carrier' || Boolean(reopen)
      const before = toRow(booking)

      booking.status = 'cancelled'
      booking.cancelled_at = new Date()
      booking.cancelled_by = actor
      booking.cancellation_reason = String(reason ?? '').slice(0, 1000) || null
      await booking.save({ session })

      await Quote.findByIdAndUpdate(
        booking.quote_id,
        { $set: { status: 'cancelled' } },
        { session },
      )

      if (shouldReopen) {
        const now = new Date()
        await Quote.updateMany(
          {
            job_id: booking.job_id,
            status: 'rejected',
            $or: [{ expires_at: null }, { expires_at: { $gt: now } }],
          },
          { $set: { status: 'pending' } },
          { session },
        )
        const pendingCount = await Quote.countDocuments({
          job_id: booking.job_id,
          status: 'pending',
        }).session(session)
        await Job.findByIdAndUpdate(
          booking.job_id,
          { $set: { status: pendingCount > 0 ? 'quoted' : 'open' } },
          { session },
        )
      } else {
        await Job.findByIdAndUpdate(
          booking.job_id,
          { $set: { status: 'cancelled' } },
          { session },
        )
      }

      result = {
        job_id: String(booking.job_id),
        customer_id: String(booking.customer_id),
        carrier_id: String(booking.carrier_id),
        reopened: shouldReopen,
        _audit: {
          bookingId: booking._id,
          numericId: booking.numericId,
          before,
          after: toRow(booking),
          actor,
          reopen: shouldReopen,
        },
      }
    })
    if (result?._audit) {
      const a = result._audit
      delete result._audit
      void writeAudit({
        action: 'status_change',
        collection: 'bookings',
        documentId: a.bookingId,
        documentNumericId: a.numericId,
        before: a.before,
        after: a.after,
        meta: { rpc: 'cancel_booking', actor: a.actor, reopen: a.reopen },
      })
    }
    return result
  } finally {
    session.endSession()
  }
}
