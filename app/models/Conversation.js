import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const ConversationSchema = new mongoose.Schema(
  {
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    carrier_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    booking_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
  },
  {
    collection: 'conversations',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(ConversationSchema, 'conversations')
ConversationSchema.index(
  { job_id: 1, carrier_id: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
)
ConversationSchema.index(
  { booking_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      booking_id: { $type: 'objectId' },
      deletedAt: null,
    },
  },
)

export const Conversation =
  mongoose.models.Conversation ||
  mongoose.model('Conversation', ConversationSchema)
