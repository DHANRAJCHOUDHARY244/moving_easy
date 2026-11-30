import mongoose from 'mongoose'

const CounterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { collection: 'counters' },
)

export const Counter =
  mongoose.models.Counter || mongoose.model('Counter', CounterSchema)

export async function nextNumericId(modelName, session) {
  const opts = {
    returnDocument: 'after',
    upsert: true,
    setDefaultsOnInsert: true,
  }
  if (session) opts.session = session
  const doc = await Counter.findByIdAndUpdate(
    modelName,
    { $inc: { seq: 1 } },
    opts,
  )
  return doc.seq
}

/**
 * Adds unique numericId on insert. Collection name used as counter key.
 */
export function withNumericId(schema, modelName) {
  schema.add({
    numericId: { type: Number },
  })
  schema.index({ numericId: 1 }, { unique: true, sparse: true })

  schema.pre('save', async function assignNumericId() {
    if (!this.isNew || this.numericId != null) return
    const session = this.$session?.()
    this.numericId = await nextNumericId(modelName, session || undefined)
  })

  schema.statics.findByNumericId = function findByNumericId(n, options = {}) {
    return this.findOne({ numericId: Number(n) }, null, options)
  }
}
