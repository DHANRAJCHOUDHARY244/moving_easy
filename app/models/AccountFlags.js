import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const AccountFlagsSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
    },
    is_active: { type: Boolean, default: true },
    deactivated_at: { type: Date, default: null },
    deactivated_reason: { type: String, default: null },
    must_change_password: { type: Boolean, default: false },
  },
  {
    collection: 'account_flags',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(AccountFlagsSchema, 'account_flags')
AccountFlagsSchema.index(
  { user_id: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
)

export const AccountFlags =
  mongoose.models.AccountFlags ||
  mongoose.model('AccountFlags', AccountFlagsSchema)
