import { createServiceClient } from '@/lib/db'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { getAccountFlags } from '@/lib/account-flags'
import { getAdminProfile } from '@/lib/require-admin'
import MemberDetailTabs from '../MemberDetailTabs'

export default async function AdminMemberDetailPage({ params }) {
  const { id } = await params
  const supabase = createServiceClient()
  const admin = await getAdminProfile()

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      'id, email, first_name, last_name, phone, role, is_admin, is_superadmin, created_at, date_of_birth, email_verified_at, timezone',
    )
    .eq('id', id)
    .maybeSingle()

  if (!profile) {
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

  const [
    { data: jobs },
    { data: carrier },
    flags,
    { data: bookingsAsCustomer },
    { data: bookingsAsCarrier },
    { data: walletTx },
    { data: notifications },
  ] = await Promise.all([
    supabase
      .from('jobs')
      .select('id, status, type, created_at, pickup_address, delivery_address')
      .eq('customer_id', id)
      .order('created_at', { ascending: false }),
    supabase.from('carrier_profiles').select('*').eq('id', id).maybeSingle(),
    getAccountFlags(id),
    supabase
      .from('bookings')
      .select('id, status, job_id, created_at, quote_id')
      .eq('customer_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('bookings')
      .select('id, status, job_id, created_at, quote_id')
      .eq('carrier_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('wallet_transactions')
      .select('id, type, amount, description, created_at')
      .eq('carrier_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('id, type, title, content, is_read, created_at, link')
      .eq('user_id', id)
      .order('created_at', { ascending: false }),
  ])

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
        flags={flags}
        carrier={carrier}
        jobs={jobs || []}
        bookingsAsCustomer={bookingsAsCustomer || []}
        bookingsAsCarrier={bookingsAsCarrier || []}
        walletTx={walletTx || []}
        notifications={notifications || []}
        canManageAdmin={!!admin?.profile?.is_superadmin}
      />
    </div>
  )
}
