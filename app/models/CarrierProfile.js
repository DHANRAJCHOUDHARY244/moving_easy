import mongoose from 'mongoose'
import { applyDomainPlugins } from '@/lib/plugins/domain'

const CarrierProfileSchema = new mongoose.Schema(
  {
    // Same _id as Profile (1:1)
    public_name: { type: String, required: true },
    slug: { type: String, default: null },
    phone: { type: String, default: null },
    profile_description: { type: String, default: null },
    legal_company_name: { type: String, default: null },
    company_registration_number: { type: String, default: null },
    gst_number: { type: String, default: null },
    is_gst_registered: { type: Boolean, default: false },
    is_individual_carrier: { type: Boolean, default: false },
    payment_methods: { type: [String], default: [] },
    payment_timeframes: { type: [String], default: [] },
    service_categories: { type: [String], default: [] },
    service_cities: { type: [String], default: [] },
    address_type: { type: String, default: null },
    address_line1: { type: String, default: null },
    address_line2: { type: String, default: null },
    street: { type: String, default: null },
    city: { type: String, default: null },
    region: { type: String, default: null },
    postcode: { type: String, default: null },
    country: { type: String, default: null },
    application_status: {
      type: String,
      default: 'pending',
      enum: ['pending', 'active', 'rejected'],
    },
    wallet_balance: { type: Number, default: 0 },
    average_rating: { type: Number, default: null },
    total_reviews: { type: Number, default: 0 },
    photos: { type: [mongoose.Schema.Types.Mixed], default: [] },
    timezone: { type: String, default: 'Pacific/Auckland' },
    submitted_at: { type: Date, default: null },
    ready_for_review_notified_at: { type: Date, default: null },
    rejection_reason: { type: String, default: null },
    resubmitted_at: { type: Date, default: null },
  },
  {
    collection: 'carrier_profiles',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
)

applyDomainPlugins(CarrierProfileSchema, 'carrier_profiles')
CarrierProfileSchema.index(
  { slug: 1 },
  {
    unique: true,
    partialFilterExpression: { slug: { $type: 'string' }, deletedAt: null },
  },
)

export const CarrierProfile =
  mongoose.models.CarrierProfile ||
  mongoose.model('CarrierProfile', CarrierProfileSchema)
