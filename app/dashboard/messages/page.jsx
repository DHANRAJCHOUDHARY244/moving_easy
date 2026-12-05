import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'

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

  let link = null
  try {
    const data = await serverApiJson(
      `/api/chat/open?conversationId=${encodeURIComponent(conversationId)}`,
    )
    link = data?.link || null
  } catch {
    link = null
  }

  if (link) redirect(link)

  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="text-xl font-semibold text-slate-900">Chat not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        This conversation link is invalid or you no longer have access.
      </p>
      <Link
        href={jobsHref}
        className="mt-6 inline-block text-sm font-medium text-teal-700 hover:underline"
      >
        Back to jobs
      </Link>
    </div>
  )
}
