import { getAuthUser, getCurrentUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import AccountForm from './AccountForm'
import LogoutButton from '../LogoutButton'

export default async function AccountPage() {
  const session = await getCurrentUser()
  const user = await getAuthUser()
  if (!session || !user) redirect('/login')

  let data
  try {
    data = await serverApiJson('/api/pages/account')
  } catch (err) {
    if (err.status === 401) redirect('/login')
    throw err
  }

  const profile = data.profile
  const jobCount = data.jobCount ?? 0
  const carrierProfile = data.carrierProfile
  const isAdmin = !!data.isAdmin
  const isCarrier = !!data.isCarrier

  return (
    <div className="max-w-3xl mx-auto px-4 pb-8 pt-6 sm:pt-10">
      <div className="md:hidden mb-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-black text-gray-900">Account</h1>
          <LogoutButton />
        </div>
        {isCarrier && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
            <Link
              href="/dashboard/carrier"
              className="shrink-0 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/carrier/settings"
              className="shrink-0 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700"
            >
              Carrier settings
            </Link>
            <Link
              href="/dashboard/carrier/wallet"
              className="shrink-0 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700"
            >
              Wallet
            </Link>
          </div>
        )}
      </div>

      <nav className="hidden md:flex gap-6 border-b border-gray-200 mb-8 overflow-x-auto scrollbar-hide">
        {isAdmin && (
          <Link
            href="/admin"
            className="pb-3 text-sm text-gray-500 hover:text-gray-900 whitespace-nowrap"
          >
            Admin
          </Link>
        )}
        {!isCarrier && !isAdmin && (
          <Link
            href="/get-prices"
            className="pb-3 text-sm text-gray-500 hover:text-gray-900 whitespace-nowrap"
          >
            Get Prices
          </Link>
        )}
        <Link
          href={
            isAdmin
              ? '/admin'
              : isCarrier
                ? '/dashboard/carrier'
                : '/dashboard'
          }
          className="pb-3 text-sm text-gray-500 hover:text-gray-900 whitespace-nowrap"
        >
          {isAdmin
            ? 'CMS home'
            : isCarrier
              ? 'Carrier dashboard'
              : `My Deliveries (${jobCount ?? 0})`}
        </Link>
        {isCarrier && (
          <Link
            href="/dashboard/carrier/settings"
            className="pb-3 text-sm text-gray-500 hover:text-gray-900 whitespace-nowrap"
          >
            Carrier Settings
          </Link>
        )}
        <Link
          href="/dashboard/account"
          className="pb-3 text-sm font-bold text-gray-900 border-b-2 border-gray-900 whitespace-nowrap"
        >
          Account
        </Link>
        <LogoutButton />
      </nav>

      <AccountForm
        user={user}
        profile={profile}
        carrierProfile={carrierProfile}
        isAdmin={isAdmin}
      />
    </div>
  )
}