import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const CarrierInsuranceSchema = new mongoose.Schema(
  {
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    provider_name: { type: String, default: null },
    coverage_amount: { type: Number, default: null },
    /** Goods in transit insurer + cover (NZD) */
    goods_and_transit_provider: { type: String, default: null },
    goods_and_transit_amount: { type: Number, default: null },
    proof_url: { type: String, default: null },
    proof_key: { type: String, default: null },
    status: {
      type: String,
      enum: ['pending', 'approved', 'disapproved'],
      default: 'pending',
    },
    reviewed_at: { type: Date, default: null },
  },
  {
    collection: 'carrier_insurance',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(CarrierInsuranceSchema, 'carrier_insurance')

export const CarrierInsurance =
  mongoose.models.CarrierInsurance ||
  mongoose.model('CarrierInsurance', CarrierInsuranceSchema)
