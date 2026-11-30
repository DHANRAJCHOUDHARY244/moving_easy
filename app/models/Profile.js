import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const ProfileSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    password_hash: { type: String, default: null },
    email_verified_at: { type: Date, default: null },
    token_version: { type: Number, default: 0 },
    first_name: { type: String, default: null },
    last_name: { type: String, default: null },
    full_name: { type: String, default: null },
    phone: { type: String, default: null },
    role: { type: String, default: 'customer', enum: ['customer', 'carrier'] },
    is_admin: { type: Boolean, default: false },
    is_superadmin: { type: Boolean, default: false },
    is_active: { type: Boolean, default: true },
    deactivated_at: { type: Date, default: null },
    deactivated_reason: { type: String, default: null },
    must_change_password: { type: Boolean, default: false },
    date_of_birth: { type: String, default: null },
    timezone: { type: String, default: null },
    avatar_url: { type: String, default: null },
  },
  {
    collection: 'profiles',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(ProfileSchema, 'profiles')
ProfileSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
)

export const Profile =
  mongoose.models.Profile || mongoose.model('Profile', ProfileSchema)
