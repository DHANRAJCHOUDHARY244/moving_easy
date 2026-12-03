import { redirect } from 'next/navigation'
import { serverApiJson } from '@/lib/server-api'
import { getAdminProfile } from '@/lib/require-admin'
import AdminNav from './AdminNav'

export default async function AdminPanelLayout({ children }) {
  const admin = await getAdminProfile()
  if (!admin) {
    redirect('/login?redirect=/admin')
  }

  let pendingCarriers = 0
  try {
    const data = await serverApiJson('/api/pages/navbar')
    pendingCarriers = data.pendingCarriers ?? 0
  } catch {
    // Nav still renders if the count query fails
  }

  return (
    <div className="min-h-[50vh] bg-[radial-gradient(ellipse_at_top,_rgba(45,212,191,0.14),_transparent_45%),radial-gradient(ellipse_at_top_right,_rgba(56,189,248,0.1),_transparent_40%),linear-gradient(180deg,#f8fffe_0%,#f0f9ff_48%,#f8fafc_100%)]">
      <AdminNav pendingCarriers={pendingCarriers} />
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-5 sm:py-8">
        {children}
      </main>
    </div>
  )
}
