import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const NotificationSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    type: { type: String, required: true },
    title: { type: String, required: true },
    link: { type: String, default: null },
    content: { type: String, default: null },
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      default: null,
    },
    conversation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      default: null,
    },
    message_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatMessage',
      default: null,
    },
    is_read: { type: Boolean, default: false },
  },
  {
    collection: 'notifications',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

applyDomainPlugins(NotificationSchema, 'notifications')
NotificationSchema.index(
  { message_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      message_id: { $type: 'objectId' },
      deletedAt: null,
    },
  },
)
NotificationSchema.index({ user_id: 1, created_at: -1 })

export const Notification =
  mongoose.models.Notification ||
  mongoose.model('Notification', NotificationSchema)
