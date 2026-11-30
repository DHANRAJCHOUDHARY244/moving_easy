import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const CarrierNotificationPreferencesSchema = new mongoose.Schema(
  {
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
    },
    job_categories: { type: mongoose.Schema.Types.Mixed, default: {} },
    email_frequency: {
      type: String,
      enum: ['instantly', 'hourly', 'daily', 'never'],
      default: 'instantly',
    },
    updates_opt_in: { type: Boolean, default: true },
    operational_area: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    collection: 'carrier_notification_preferences',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(
  CarrierNotificationPreferencesSchema,
  'carrier_notification_preferences',
)
CarrierNotificationPreferencesSchema.index(
  { carrier_id: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
)

export const CarrierNotificationPreferences =
  mongoose.models.CarrierNotificationPreferences ||
  mongoose.model(
    'CarrierNotificationPreferences',
    CarrierNotificationPreferencesSchema,
  )
