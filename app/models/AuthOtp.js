import mongoose from 'mongoose'

/** No soft-delete — short-lived OTP rows with TTL. */
const AuthOtpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, index: true },
    code_hash: { type: String, required: true },
    purpose: {
      type: String,
      required: true,
      enum: ['VERIFY_OTP', 'FORGOT_PASSWORD_OTP'],
    },
    expires_at: { type: Date, required: true },
    consumed_at: { type: Date, default: null },
  },
  {
    collection: 'auth_otps',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

AuthOtpSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 })

export const AuthOtp =
  mongoose.models.AuthOtp || mongoose.model('AuthOtp', AuthOtpSchema)
