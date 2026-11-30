import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const CarrierDocumentSchema = new mongoose.Schema(
  {
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    document_type: {
      type: String,
      enum: ['proof_of_address', 'driving_license', 'identity', 'other'],
      required: true,
    },
    file_url: { type: String, default: null },
    file_key: { type: String, default: null },
    status: {
      type: String,
      enum: ['pending', 'approved', 'disapproved'],
      default: 'pending',
    },
    reviewed_at: { type: Date, default: null },
  },
  {
    collection: 'carrier_documents',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(CarrierDocumentSchema, 'carrier_documents')

export const CarrierDocument =
  mongoose.models.CarrierDocument ||
  mongoose.model('CarrierDocument', CarrierDocumentSchema)
