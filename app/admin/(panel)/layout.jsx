import { redirect } from 'next/navigation'
import { createServiceClient } from '@/lib/db'
import { getAdminProfile } from '@/lib/require-admin'
import AdminNav from './AdminNav'

export default async function AdminPanelLayout({ children }) {
  const admin = await getAdminProfile()
  if (!admin) {
    redirect('/login?redirect=/admin')
  }

  let pendingCarriers = 0
  try {
    const supabase = createServiceClient()
    const { count } = await supabase
      .from('carrier_profiles')
      .select('*', { count: 'exact', head: true })
      .eq('application_status', 'pending')
    pendingCarriers = count ?? 0
  } catch {
    // Nav still renders if the count query fails
  }

  return (
    <div className="min-h-[50vh] bg-gray-50">
      <AdminNav pendingCarriers={pendingCarriers} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-8">{children}</main>
    </div>
  )
}
