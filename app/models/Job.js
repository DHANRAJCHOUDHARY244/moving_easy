import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const JobSchema = new mongoose.Schema(
  {
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profile',
      required: true,
      index: true,
    },
    type: { type: String, required: true },
    pickup_address: { type: String, required: true },
    delivery_address: { type: String, required: true },
    pickup_lat: { type: Number, default: null },
    pickup_lng: { type: Number, default: null },
    delivery_lat: { type: Number, default: null },
    delivery_lng: { type: Number, default: null },
    pickup_floor: { type: String, default: null },
    delivery_floor: { type: String, default: null },
    move_date_type: { type: String, default: null },
    move_date_from: { type: String, default: null },
    move_date_to: { type: String, default: null },
    item_loading: { type: String, default: null },
    item_unloading: { type: String, default: null },
    description: { type: String, default: null },
    status: {
      type: String,
      default: 'open',
      enum: ['open', 'quoted', 'booked', 'completed', 'cancelled'],
      index: true,
    },
  },
  {
    collection: 'jobs',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(JobSchema, 'jobs')

export const Job = mongoose.models.Job || mongoose.model('Job', JobSchema)
