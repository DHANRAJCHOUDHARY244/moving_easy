import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { getAuthUser } from '@/lib/auth'
import SupportChatPanel from '@/components/support/SupportChatPanel'
import LiveAdminsStrip from '@/components/support/LiveAdminsStrip'

export const dynamic = 'force-dynamic'

export default async function CarrierSupportPage() {
  const user = await getAuthUser()
  if (!user) redirect('/login?redirect=/dashboard/carrier/support')
  if (user.role === 'customer' && !user.is_admin) {
    redirect('/dashboard/support')
  }

  return (
    <div className="mx-auto max-w-2xl px-1 py-2 sm:py-4">
      <Link
        href="/dashboard/carrier"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-teal-700"
      >
        <ChevronLeft size={16} />
        Home
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-800">
        Carrier support
      </h1>
      <p className="mt-1 mb-4 text-sm text-slate-500">
        Chat with Moving Easy support about jobs, wallet, or account help.
      </p>
      <div className="mb-4">
        <LiveAdminsStrip title="Support agents online" />
      </div>
      <SupportChatPanel currentUserId={user.id} title="Chat with support" />
    </div>
  )
}
