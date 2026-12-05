import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import MessagesOpenClient from './MessagesOpenClient'

export const dynamic = 'force-dynamic'

export default async function MessagesDeepLinkPage({ searchParams }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const params = await searchParams
  const conversationId = String(params?.c || params?.conversationId || '').trim()
  const jobsHref =
    user.role === 'carrier' ? '/dashboard/carrier/jobs' : '/dashboard/jobs'

  if (!conversationId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Messages</h1>
        <p className="mt-2 text-sm text-slate-600">
          Open a job to continue chatting with the other party.
        </p>
        <Link
          href={jobsHref}
          className="mt-6 inline-block text-sm font-medium text-teal-700 hover:underline"
        >
          Go to jobs
        </Link>
      </div>
    )
  }

  // Resolve in the browser via same-origin /api rewrite (reliable cookies + latest backend route).
  return (
    <MessagesOpenClient conversationId={conversationId} jobsHref={jobsHref} />
  )
}
