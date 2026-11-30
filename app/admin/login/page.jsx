import { redirect } from 'next/navigation'

/** Staff use the same /login form as everyone else. */
export default async function AdminLoginRedirectPage({ searchParams }) {
  const sp = await searchParams
  const redirectTo = sp?.redirect
  const params = new URLSearchParams()
  if (typeof redirectTo === 'string' && redirectTo.startsWith('/admin')) {
    params.set('redirect', redirectTo)
  } else {
    params.set('redirect', '/admin')
  }
  redirect(`/login?${params.toString()}`)
}
