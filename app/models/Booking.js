import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const BookingSchema = new mongoose.Schema(
  {
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    quote_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quote',
      required: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    status: {
      type: String,
      default: 'confirmed',
      enum: ['confirmed', 'completed', 'cancelled'],
      index: true,
    },
    viewed_by_carrier: { type: Boolean, default: false },
    completed_at: { type: Date, default: null },
    completed_by: { type: String, default: null },
    cancelled_at: { type: Date, default: null },
    cancelled_by: { type: String, default: null },
    cancellation_reason: { type: String, default: null },
  },
  {
    collection: 'bookings',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(BookingSchema, 'bookings')
BookingSchema.index(
  { job_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      deletedAt: null,
      status: { $in: ['confirmed', 'completed'] },
    },
  },
)

export const Booking =
  mongoose.models.Booking || mongoose.model('Booking', BookingSchema)
