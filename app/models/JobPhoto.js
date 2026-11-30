import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const JobPhotoSchema = new mongoose.Schema(
  {
    job_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    storage_path: { type: String, default: null },
    url: { type: String, default: null },
    file_key: { type: String, default: null },
  },
  {
    collection: 'job_photos',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
)

applyDomainPlugins(JobPhotoSchema, 'job_photos')

export const JobPhoto =
  mongoose.models.JobPhoto || mongoose.model('JobPhoto', JobPhotoSchema)
