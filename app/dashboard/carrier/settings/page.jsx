import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import SettingsTabs from './SettingsTabs'

export default async function CarrierSettingsPage({ searchParams }) {
  const { tab } = await searchParams
  const user = await getAuthUser()
  if (!user) redirect('/login')

  let data
  try {
    data = await serverApiJson('/api/pages/carrier-settings')
  } catch (err) {
    if (err.status === 403 || err.status === 401) redirect('/dashboard')
    throw err
  }

  const profile = data.profile
  const carrier = data.carrier

  if (profile?.role !== 'carrier' && !carrier) {
    redirect('/dashboard')
  }

  return (
    <SettingsTabs
      initialTab={tab}
      carrier={carrier}
      profile={profile}
      userEmail={user.email}
      telephones={data.telephones ?? []}
      documents={data.documents ?? []}
      insurance={data.insurance ?? []}
      notifications={data.notifications}
    />
  )
}