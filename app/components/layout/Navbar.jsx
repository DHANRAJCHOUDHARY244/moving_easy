import { getCurrentUser } from '@/lib/auth'
import { createClient, createServiceClient } from '@/lib/db'
import { buildProfileCompletion } from '@/lib/profile-completion'
import NavbarClient from './NavbarClient'

export default async function Navbar() {
  const sessionUser = await getCurrentUser()

  if (!sessionUser) {
    return (
      <NavbarClient
        user={null}
        firstName={null}
        role={null}
        isAdmin={false}
        pendingCarriers={0}
        avatarUrl={null}
        profilePercent={0}
      />
    )
  }

  const user = { id: sessionUser.id, email: sessionUser.email }
  const isAdmin = sessionUser.is_admin || false
  let pendingCarriers = 0
  let avatarUrl = null
  let profilePercent = 0

  try {
    const supabase = await createClient()
    const { data: profile } = await supabase
      .from('profiles')
      .select(
        'first_name, last_name, phone, avatar_url, email_verified_at',
      )
      .eq('id', sessionUser.id)
      .maybeSingle()

    avatarUrl = profile?.avatar_url || null
    profilePercent = buildProfileCompletion({
      first_name: profile?.first_name || sessionUser.first_name,
      last_name: profile?.last_name || sessionUser.last_name,
      phone: profile?.phone || sessionUser.phone,
      avatar_url: avatarUrl,
      email_verified_at:
        profile?.email_verified_at || sessionUser.email_verified_at,
    }).percent
  } catch {
    // optional enrichment
  }

  if (isAdmin) {
    try {
      const adminDb = createServiceClient()
      const { count } = await adminDb
        .from('carrier_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('application_status', 'pending')
      pendingCarriers = count ?? 0
    } catch {
      // Badge optional
    }
  }

  return (
    <NavbarClient
      user={user}
      firstName={sessionUser.first_name || null}
      role={sessionUser.role || null}
      isAdmin={isAdmin}
      pendingCarriers={pendingCarriers}
      avatarUrl={avatarUrl}
      profilePercent={profilePercent}
    />
  )
}
