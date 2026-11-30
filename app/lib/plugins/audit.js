import mongoose from 'mongoose'
import { stripSecrets, toRow } from '@/lib/plugins/serialize'

/** Noise / ephemeral auth collections — never write audit rows for these. */
export const AUDIT_SKIP_COLLECTIONS = new Set([
  'refresh_tokens',
  'auth_otps',
  'counters',
  'audit_logs',
])

const VALID_ACTIONS = new Set([
  'create',
  'update',
  'soft_delete',
  'restore',
  'hard_delete',
  'login',
  'logout',
  'status_change',
  'password_reset',
])

/** Async local-ish audit context set by API routes when available. */
let auditContext = {
  actorId: null,
  actorRole: 'system',
  meta: {},
}

function asObjectId(value) {
  if (value == null || value === '') return undefined
  if (value instanceof mongoose.Types.ObjectId) return value
  if (
    typeof value === 'string' &&
    mongoose.Types.ObjectId.isValid(value) &&
    /^[0-9a-f]{24}$/i.test(value)
  ) {
    return new mongoose.Types.ObjectId(value)
  }
  return undefined
}

export function setAuditContext(ctx = {}) {
  auditContext = {
    actorId: ctx.actorId ?? null,
    actorRole: ctx.actorRole || 'system',
    meta: ctx.meta || {},
  }
}

export function getAuditContext() {
  return auditContext
}

export function clearAuditContext() {
  auditContext = { actorId: null, actorRole: 'system', meta: {} }
}

/**
 * Write an audit log row. Never throws to callers (logs errors).
 */
export async function writeAudit({
  action,
  collection,
  documentId,
  documentNumericId = null,
  before = null,
  after = null,
  actorId,
  actorRole,
  meta,
  session,
}) {
  try {
    if (!collection || AUDIT_SKIP_COLLECTIONS.has(String(collection))) return
    if (!VALID_ACTIONS.has(String(action))) return

    const { AuditLog } = await import('@/models/AuditLog')
    const ctx = getAuditContext()
    const actor =
      actorId !== undefined ? asObjectId(actorId) : asObjectId(ctx.actorId)
    const doc = {
      action: String(action),
      entity: String(collection),
      documentId: asObjectId(documentId),
      documentNumericId:
        documentNumericId == null || Number.isNaN(Number(documentNumericId))
          ? null
          : Number(documentNumericId),
      actorId: actor ?? null,
      actorRole: actorRole || ctx.actorRole || 'system',
      before: before ? stripSecrets(before) : null,
      after: after ? stripSecrets(after) : null,
      meta: { ...(ctx.meta || {}), ...(meta || {}) },
    }
    if (session) {
      await AuditLog.create([doc], { session })
    } else {
      await AuditLog.create(doc)
    }
  } catch (err) {
    console.error('[audit]', err?.message || err)
  }
}

/**
 * Attach create/update audit hooks. Soft-delete/restore call writeAudit explicitly
 * from the query layer / methods.
 */
export function withAudit(schema, collectionName) {
  schema.pre('save', function auditPreSave() {
    this.$locals = this.$locals || {}
    this.$locals._wasNew = this.isNew
    if (!this.isNew) {
      this.$locals._before = toRow(this, { stripSecrets: true })
    }
  })

  schema.post('save', async function auditPostSave(doc) {
    // Inside a multi-doc transaction the caller writes audit with the same
    // session; auto-audit here would conflict / retry forever.
    if (typeof doc.$session === 'function' && doc.$session()) return

    const wasNew = doc.$locals?._wasNew
    const before = doc.$locals?._before || null
    const after = toRow(doc, { stripSecrets: true })
    await writeAudit({
      action: wasNew ? 'create' : 'update',
      collection: collectionName,
      documentId: doc._id,
      documentNumericId: doc.numericId ?? null,
      before: wasNew ? null : before,
      after,
    })
  })
}
