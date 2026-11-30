import mongoose from 'mongoose'

const CompanySettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'company' },
    platform_fee_rate: {
      type: Number,
      default: 0.18,
      min: 0,
      max: 1,
    },
    min_wallet_to_quote: {
      type: Number,
      default: 1,
      min: 0,
    },
    updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      default: null,
    },
  },
  {
    collection: 'company_settings',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

export const CompanySettings =
  mongoose.models.CompanySettings ||
  mongoose.model('CompanySettings', CompanySettingsSchema)
