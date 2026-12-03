import { serverApiJson } from '@/lib/server-api'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import MemberDetailTabs from '../MemberDetailTabs'

export default async function AdminMemberDetailPage({ params }) {
  const { id } = await params

  let pageData
  try {
    pageData = await serverApiJson(`/api/pages/admin-member/${id}`)
  } catch (err) {
    if (err.status === 404) {
      return (
        <div>
          <Link
            href="/admin/members"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
          >
            <ChevronLeft size={16} />
            Back to members
          </Link>
          <p className="text-gray-400 text-sm">Member not found.</p>
        </div>
      )
    }
    throw err
  }

  const profile = pageData.profile

  return (
    <div>
      <Link
        href="/admin/members"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
      >
        <ChevronLeft size={16} />
        Back to members
      </Link>

      <MemberDetailTabs
        memberId={id}
        profile={profile}
        flags={pageData.flags ?? {}}
        carrier={pageData.carrier}
        jobs={pageData.jobs ?? []}
        bookingsAsCustomer={pageData.bookingsAsCustomer ?? []}
        bookingsAsCarrier={pageData.bookingsAsCarrier ?? []}
        walletTx={pageData.walletTx ?? []}
        notifications={pageData.notifications ?? []}
        canManageAdmin={!!pageData.canManageAdmin}
        canManageLifecycle={!!pageData.canManageLifecycle}
      />
    </div>
  )
}