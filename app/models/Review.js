import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const ReviewSchema = new mongoose.Schema(
  {
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    booking_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 10 },
    comment: { type: String, default: null },
  },
  {
    collection: 'reviews',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

applyDomainPlugins(ReviewSchema, 'reviews')
ReviewSchema.index(
  { booking_id: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
)

export const Review =
  mongoose.models.Review || mongoose.model('Review', ReviewSchema)
