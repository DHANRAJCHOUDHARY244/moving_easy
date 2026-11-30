import mongoose from 'mongoose'

/**
 * Soft-delete plugin: deletedAt / deletedBy / deletedReason.
 * Default finds exclude soft-deleted docs.
 */
export function withSoftDelete(schema) {
  schema.add({
    deletedAt: { type: Date, default: null, index: true },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      ref: 'Profile',
    },
    deletedReason: { type: String, default: null },
  })

  function notDeleted(query) {
    const opts = query.getOptions?.() || {}
    if (opts.withDeleted || opts.onlyDeleted) return
    const cond = query.getQuery()
    if (cond.deletedAt !== undefined) return
    query.where({ deletedAt: null })
  }

  schema.pre(/^find/, function softDeleteFind() {
    const opts = this.getOptions?.() || {}
    if (opts.onlyDeleted) {
      this.where({ deletedAt: { $ne: null } })
      return
    }
    notDeleted(this)
  })

  schema.pre('countDocuments', function softDeleteCount() {
    notDeleted(this)
  })

  schema.pre('aggregate', function softDeleteAggregate() {
    const opts = this.options || {}
    if (opts.withDeleted || opts.onlyDeleted) return
    this.pipeline().unshift({ $match: { deletedAt: null } })
  })

  schema.methods.softDelete = async function softDelete(actorId, reason) {
    this.deletedAt = new Date()
    this.deletedBy = actorId || null
    this.deletedReason = reason || null
    await this.save()
    return this
  }

  schema.methods.restore = async function restore() {
    this.deletedAt = null
    this.deletedBy = null
    this.deletedReason = null
    await this.save()
    return this
  }

  schema.statics.softDeleteById = async function softDeleteById(
    id,
    actorId,
    reason,
  ) {
    return this.findByIdAndUpdate(
      id,
      {
        deletedAt: new Date(),
        deletedBy: actorId || null,
        deletedReason: reason || null,
      },
      { returnDocument: 'after' },
    )
  }

  schema.statics.findWithDeleted = function findWithDeleted(filter = {}) {
    return this.find(filter).setOptions({ withDeleted: true })
  }

  schema.statics.findDeleted = function findDeleted(filter = {}) {
    return this.find(filter).setOptions({ onlyDeleted: true })
  }
}
