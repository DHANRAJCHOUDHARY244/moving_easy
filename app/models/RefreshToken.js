import mongoose from 'mongoose'

/** No soft-delete — revoke via revoked_at; TTL on expires_at. */
const RefreshTokenSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    jti_hash: { type: String, required: true, unique: true },
    expires_at: { type: Date, required: true },
    revoked_at: { type: Date, default: null },
    user_agent: { type: String, default: null },
    ip: { type: String, default: null },
  },
  {
    collection: 'refresh_tokens',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

RefreshTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 })

export const RefreshToken =
  mongoose.models.RefreshToken ||
  mongoose.model('RefreshToken', RefreshTokenSchema)
