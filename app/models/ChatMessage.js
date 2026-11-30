import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const ChatMessageSchema = new mongoose.Schema(
  {
    conversation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    sender_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
    },
    content: { type: String, required: true },
    read_at: { type: Date, default: null },
  },
  {
    collection: 'chat_messages',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

applyDomainPlugins(ChatMessageSchema, 'chat_messages')

export const ChatMessage =
  mongoose.models.ChatMessage ||
  mongoose.model('ChatMessage', ChatMessageSchema)
