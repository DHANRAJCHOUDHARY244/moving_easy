import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { getAuthUser } from '@/lib/auth'
import SupportChatPanel from '@/components/support/SupportChatPanel'
import LiveAdminsStrip from '@/components/support/LiveAdminsStrip'

export const dynamic = 'force-dynamic'

export default async function CustomerSupportPage() {
  const user = await getAuthUser()
  if (!user) redirect('/login?redirect=/dashboard/support')
  if (user.role === 'carrier') redirect('/dashboard/carrier/support')

  return (
    <div className="mx-auto max-w-2xl px-3 py-5 sm:px-4 sm:py-8">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-teal-700"
      >
        <ChevronLeft size={16} />
        Dashboard
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-800">
        Support chat
      </h1>
      <p className="mt-1 mb-4 text-sm text-slate-500">
        Message the Moving Easy team — live agents show below when online.
      </p>
      <div className="mb-4">
        <LiveAdminsStrip />
      </div>
      <SupportChatPanel currentUserId={user.id} title="Chat with support" />
    </div>
  )
}
