import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const JobItemSchema = new mongoose.Schema(
  {
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    name: { type: String, default: null },
    quantity: { type: Number, default: 1 },
    length_cm: { type: Number, default: null },
    width_cm: { type: Number, default: null },
    height_cm: { type: Number, default: null },
    weight_kg: { type: Number, default: null },
    notes: { type: String, default: null },
  },
  {
    collection: 'job_items',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

applyDomainPlugins(JobItemSchema, 'job_items')

export const JobItem =
  mongoose.models.JobItem || mongoose.model('JobItem', JobItemSchema)
