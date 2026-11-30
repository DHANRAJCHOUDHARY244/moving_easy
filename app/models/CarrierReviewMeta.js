import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const CarrierReviewMetaSchema = new mongoose.Schema(
  {
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
    },
    rejection_reason: { type: String, default: null },
    resubmitted_at: { type: Date, default: null },
  },
  {
    collection: 'carrier_review_meta',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(CarrierReviewMetaSchema, 'carrier_review_meta')
CarrierReviewMetaSchema.index(
  { carrier_id: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
)

export const CarrierReviewMeta =
  mongoose.models.CarrierReviewMeta ||
  mongoose.model('CarrierReviewMeta', CarrierReviewMetaSchema)
