import { getCurrentUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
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

  let nav = {
    user: { id: sessionUser.id, email: sessionUser.email },
    firstName: sessionUser.first_name || null,
    role: sessionUser.role || null,
    isAdmin: !!sessionUser.is_admin,
    pendingCarriers: 0,
    avatarUrl: null,
    profilePercent: 0,
  }

  try {
    const data = await serverApiJson('/api/pages/navbar')
    nav = {
      user: data.user ?? nav.user,
      firstName: data.firstName ?? nav.firstName,
      role: data.role ?? nav.role,
      isAdmin: !!data.isAdmin,
      pendingCarriers: data.pendingCarriers ?? 0,
      avatarUrl: data.avatarUrl ?? null,
      profilePercent: data.profilePercent ?? 0,
    }
  } catch {
    nav.user = { id: sessionUser.id, email: sessionUser.email }
    nav.firstName = sessionUser.first_name || null
    nav.role = sessionUser.role || null
    nav.isAdmin = !!sessionUser.is_admin
  }

  return (
    <NavbarClient
      user={nav.user}
      firstName={nav.firstName}
      role={nav.role}
      isAdmin={nav.isAdmin}
      pendingCarriers={nav.pendingCarriers}
      avatarUrl={nav.avatarUrl}
      profilePercent={nav.profilePercent}
    />
  )
}