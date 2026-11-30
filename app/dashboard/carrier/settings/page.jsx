import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import SettingsTabs from './SettingsTabs'

export default async function CarrierSettingsPage({ searchParams }) {
  const { tab } = await searchParams
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: carrier }] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'first_name, last_name, date_of_birth, role, avatar_url, timezone, phone, email_verified_at',
      )
      .eq('id', user.id)
      .single(),
    supabase.from('carrier_profiles').select('*').eq('id', user.id).maybeSingle(),
  ])

  // Carrier settings require a carrier account (role and/or carrier_profiles row)
  if (profile?.role !== 'carrier' && !carrier) {
    redirect('/dashboard')
  }

  // Heal mismatched accounts: carrier profile exists but role still "customer"
  if (carrier && profile?.role !== 'carrier') {
    const { createServiceClient } = await import('@/lib/db')
    await createServiceClient()
      .from('profiles')
      .update({ role: 'carrier' })
      .eq('id', user.id)
  }

  // Fetch related data in parallel
  const [
    { data: telephones },
    { data: documents },
    { data: insurance },
    { data: notifications },
  ] = await Promise.all([
    supabase
      .from('carrier_telephones')
      .select('*')
      .eq('carrier_id', user.id)
      .order('created_at', { ascending: true }),
    supabase
      .from('carrier_documents')
      .select('*')
      .eq('carrier_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('carrier_insurance')
      .select('*')
      .eq('carrier_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('carrier_notification_preferences')
      .select('*')
      .eq('carrier_id', user.id)
      .single(),
  ])

  return (
    <SettingsTabs
      initialTab={tab}
      carrier={carrier}
      profile={profile}
      userEmail={user.email}
      telephones={telephones ?? []}
      documents={documents ?? []}
      insurance={insurance ?? []}
      notifications={notifications}
    />
  )
}
