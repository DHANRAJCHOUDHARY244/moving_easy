import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const WalletTransactionSchema = new mongoose.Schema(
  {
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['topup', 'fee_deduction'],
    },
    amount: { type: Number, required: true },
    description: { type: String, default: null },
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      default: null,
    },
    quote_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quote',
      default: null,
    },
    stripe_payment_intent_id: { type: String, default: null },
  },
  {
    collection: 'wallet_transactions',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

applyDomainPlugins(WalletTransactionSchema, 'wallet_transactions')
WalletTransactionSchema.index(
  { stripe_payment_intent_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      stripe_payment_intent_id: { $type: 'string' },
      deletedAt: null,
    },
  },
)

export const WalletTransaction =
  mongoose.models.WalletTransaction ||
  mongoose.model('WalletTransaction', WalletTransactionSchema)
