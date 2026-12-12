import {
  Bell,
  MessageSquare,
  PackageCheck,
  FileText,
  CircleCheck,
  CircleX,
  Star,
  Truck,
} from 'lucide-react'

export const NOTIFICATION_STYLE = {
  chat_message: { icon: MessageSquare, bg: 'bg-blue-100', fg: 'text-blue-700' },
  support_message: { icon: MessageSquare, bg: 'bg-teal-100', fg: 'text-teal-700' },
  new_quote: { icon: FileText, bg: 'bg-teal-100', fg: 'text-teal-700' },
  quote_accepted: { icon: PackageCheck, bg: 'bg-green-100', fg: 'text-green-700' },
  quote_competition: { icon: FileText, bg: 'bg-amber-100', fg: 'text-amber-800' },
  booking_completed: { icon: CircleCheck, bg: 'bg-teal-100', fg: 'text-teal-700' },
  booking_cancelled: { icon: CircleX, bg: 'bg-red-100', fg: 'text-red-600' },
  job_cancelled: { icon: CircleX, bg: 'bg-red-100', fg: 'text-red-600' },
  fee_refund_approved: { icon: CircleCheck, bg: 'bg-green-100', fg: 'text-green-700' },
  fee_refund_rejected: { icon: CircleX, bg: 'bg-red-100', fg: 'text-red-600' },
  new_review: { icon: Star, bg: 'bg-amber-100', fg: 'text-amber-700' },
  new_job: { icon: Truck, bg: 'bg-teal-100', fg: 'text-teal-700' },
  carrier_ready: { icon: Truck, bg: 'bg-amber-100', fg: 'text-amber-800' },
}

export const DEFAULT_NOTIFICATION_STYLE = {
  icon: Bell,
  bg: 'bg-zinc-100',
  fg: 'text-zinc-600',
}

export function mapNotificationRow(n) {
  return {
    id: n.id,
    type: n.type,
    title:
      n.title ||
      (n.type === 'chat_message' ? 'New message' : 'Notification'),
    content: n.content,
    link: n.link,
    jobId: n.jobId ?? n.job_id ?? null,
    conversationId: n.conversationId ?? n.conversation_id ?? null,
    isRead: !!(n.isRead ?? n.is_read),
    createdAt: n.createdAt ?? n.created_at ?? null,
  }
}

function jobChatHref(jobId, { isCarrier = false, isAdmin = false } = {}) {
  if (isAdmin) return `/admin/jobs/${jobId}`
  return isCarrier
    ? `/dashboard/carrier/jobs/${jobId}`
    : `/dashboard/jobs/${jobId}`
}

const WEAK_LIST_LINKS = new Set([
  '/dashboard/carrier/bookings',
  '/dashboard/carrier/quotes',
  '/dashboard/jobs',
  '/dashboard/carrier',
])

export function notificationHref(n, { isCarrier = false, isAdmin = false } = {}) {
  const jobId =
    n.jobId != null && typeof n.jobId !== 'object' ? String(n.jobId) : null

  // Legacy chat deep-links pointed at a missing /dashboard/messages page.
  // Prefer the job chat page when we know the job.
  const rawLink = typeof n.link === 'string' ? n.link : ''
  if (rawLink.startsWith('/dashboard/messages')) {
    if (jobId) return jobChatHref(jobId, { isCarrier, isAdmin })
    try {
      const q = new URL(rawLink, 'https://movingeasy.local').searchParams
      const c = q.get('c') || q.get('conversationId')
      if (c) return `/dashboard/messages?c=${encodeURIComponent(c)}`
    } catch {
      // keep falling through
    }
  }

  // Prefer job deep-link over list pages when we know the job.
  if (jobId && (!rawLink || WEAK_LIST_LINKS.has(rawLink.split('?')[0]))) {
    return jobChatHref(jobId, { isCarrier, isAdmin })
  }

  if (rawLink.startsWith('/')) return rawLink

  if (jobId) return jobChatHref(jobId, { isCarrier, isAdmin })

  if (n.conversationId) {
    return `/dashboard/messages?c=${encodeURIComponent(String(n.conversationId))}`
  }

  if (isAdmin) return '/admin'
  return isCarrier ? '/dashboard/carrier' : '/dashboard/jobs'
}
