import mongoose from 'mongoose'
import { withNumericId } from '@/lib/plugins/numericId'

const AuditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: [
        'create',
        'update',
        'soft_delete',
        'restore',
        'hard_delete',
        'login',
        'logout',
        'status_change',
        'password_reset',
      ],
    },
    // Named entity (not "collection") to avoid clashing with mongoose options
    entity: { type: String, required: true, index: true },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true,
    },
    documentNumericId: { type: Number, default: null },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      default: null,
      index: true,
    },
    actorRole: {
      type: String,
      default: 'system',
    },
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    after: { type: mongoose.Schema.Types.Mixed, default: null },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    collection: 'audit_logs',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

withNumericId(AuditLogSchema, 'audit_logs')

AuditLogSchema.index({ entity: 1, documentId: 1, created_at: -1 })
AuditLogSchema.index({ action: 1, created_at: -1 })
AuditLogSchema.index({ actorId: 1, created_at: -1 })

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema)
