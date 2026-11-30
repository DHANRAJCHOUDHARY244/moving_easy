import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const QuoteSchema = new mongoose.Schema(
  {
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    price: { type: Number, required: true },
    message: { type: String, default: null },
    status: {
      type: String,
      default: 'pending',
      enum: ['pending', 'accepted', 'rejected', 'withdrawn', 'cancelled'],
      index: true,
    },
    previous_price: { type: Number, default: null },
    collection_date_type: { type: String, default: null },
    collection_within_days: { type: Number, default: null },
    collection_date_from: { type: String, default: null },
    collection_date_to: { type: String, default: null },
    payment_timeframes: { type: [String], default: null },
    payment_methods: { type: [String], default: null },
    expires_at: { type: Date, default: null },
    electric_vehicle: { type: Boolean, default: false },
    carrier_notes: { type: String, default: null },
  },
  {
    collection: 'quotes',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(QuoteSchema, 'quotes')
QuoteSchema.index(
  { job_id: 1, carrier_id: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
)

export const Quote =
  mongoose.models.Quote || mongoose.model('Quote', QuoteSchema)
