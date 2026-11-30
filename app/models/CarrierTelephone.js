import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const CarrierTelephoneSchema = new mongoose.Schema(
  {
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    country_code: { type: String, default: '+64' },
    number: { type: String, required: true },
    type: {
      type: String,
      enum: ['mobile', 'landline'],
      default: 'mobile',
    },
  },
  {
    collection: 'carrier_telephones',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(CarrierTelephoneSchema, 'carrier_telephones')

export const CarrierTelephone =
  mongoose.models.CarrierTelephone ||
  mongoose.model('CarrierTelephone', CarrierTelephoneSchema)
