export { Profile } from '@/models/Profile'
export { AccountFlags } from '@/models/AccountFlags'
export { CarrierProfile } from '@/models/CarrierProfile'
export { CarrierReviewMeta } from '@/models/CarrierReviewMeta'
export { CarrierTelephone } from '@/models/CarrierTelephone'
export { CarrierDocument } from '@/models/CarrierDocument'
export { CarrierInsurance } from '@/models/CarrierInsurance'
export { CarrierNotificationPreferences } from '@/models/CarrierNotificationPreferences'
export { Job } from '@/models/Job'
export { JobItem } from '@/models/JobItem'
export { JobPhoto } from '@/models/JobPhoto'
export { Quote } from '@/models/Quote'
export { Booking } from '@/models/Booking'
export { Review } from '@/models/Review'
export { WalletTransaction } from '@/models/WalletTransaction'
export { Conversation } from '@/models/Conversation'
export { ChatMessage } from '@/models/ChatMessage'
export { Notification } from '@/models/Notification'
export { AuthOtp } from '@/models/AuthOtp'
export { RefreshToken } from '@/models/RefreshToken'
export { AuditLog } from '@/models/AuditLog'
export { CompanySettings } from '@/models/CompanySettings'
export { Counter } from '@/lib/plugins/numericId'
import { Profile } from '@/models/Profile'
import { AccountFlags } from '@/models/AccountFlags'
import { CarrierProfile } from '@/models/CarrierProfile'
import { CarrierReviewMeta } from '@/models/CarrierReviewMeta'
import { CarrierTelephone } from '@/models/CarrierTelephone'
import { CarrierDocument } from '@/models/CarrierDocument'
import { CarrierInsurance } from '@/models/CarrierInsurance'
import { CarrierNotificationPreferences } from '@/models/CarrierNotificationPreferences'
import { Job } from '@/models/Job'
import { JobItem } from '@/models/JobItem'
import { JobPhoto } from '@/models/JobPhoto'
import { Quote } from '@/models/Quote'
import { Booking } from '@/models/Booking'
import { Review } from '@/models/Review'
import { WalletTransaction } from '@/models/WalletTransaction'
import { Conversation } from '@/models/Conversation'
import { ChatMessage } from '@/models/ChatMessage'
import { Notification } from '@/models/Notification'
import { AuthOtp } from '@/models/AuthOtp'
import { RefreshToken } from '@/models/RefreshToken'
import { AuditLog } from '@/models/AuditLog'
import { CompanySettings } from '@/models/CompanySettings'

/** table name → Model (matches former Postgres / Supabase tables) */
export const MODEL_MAP = {
  profiles: Profile,
  account_flags: AccountFlags,
  carrier_profiles: CarrierProfile,
  carrier_review_meta: CarrierReviewMeta,
  carrier_telephones: CarrierTelephone,
  carrier_documents: CarrierDocument,
  carrier_insurance: CarrierInsurance,
  carrier_notification_preferences: CarrierNotificationPreferences,
  jobs: Job,
  job_items: JobItem,
  job_photos: JobPhoto,
  quotes: Quote,
  bookings: Booking,
  reviews: Review,
  wallet_transactions: WalletTransaction,
  conversations: Conversation,
  chat_messages: ChatMessage,
  notifications: Notification,
  auth_otps: AuthOtp,
  refresh_tokens: RefreshToken,
  audit_logs: AuditLog,
  company_settings: CompanySettings,
}

/** FK / embed relations for nested supabase-style selects */
export const RELATIONS = {
  quotes: {
    jobs: { local: 'job_id', model: Job, many: false },
    carrier_profiles: { local: 'carrier_id', model: CarrierProfile, many: false },
  },
  bookings: {
    jobs: { local: 'job_id', model: Job, many: false },
    carrier_profiles: { local: 'carrier_id', model: CarrierProfile, many: false },
  },
  jobs: {
    job_items: { foreign: 'job_id', model: JobItem, many: true },
    job_photos: { foreign: 'job_id', model: JobPhoto, many: true },
    quotes: { foreign: 'job_id', model: Quote, many: true },
  },
  reviews: {
    carrier_profiles: { local: 'carrier_id', model: CarrierProfile, many: false },
    jobs: { local: 'job_id', model: Job, many: false },
  },
  conversations: {
    jobs: { local: 'job_id', model: Job, many: false },
  },
  chat_messages: {
    conversations: { local: 'conversation_id', model: Conversation, many: false },
  },
}
