import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import QuickActions from './QuickActions'
import ProfileChecklist from '@/components/ProfileChecklist'
import { loadChecklist } from '@/lib/carrier-profile'
import { getCarrierReviewMeta } from '@/lib/account-flags'
import ResubmitButton from './ResubmitButton'
import CarrierAvatarUpload from './CarrierAvatarUpload'
import CarrierDashboardCharts from './CarrierDashboardCharts'
import { loadCarrierAnalytics } from '@/lib/carrier-analytics'

export default async function CarrierDashboardPage() {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  const supabase = await createClient()
  const [{ data: profile }, { data: carrier }] = await Promise.all([
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single(),
    supabase.from('carrier_profiles').select('*').eq('id', user.id).maybeSingle(),
  ])

  if (profile?.role === 'customer' && !carrier) redirect('/dashboard')

  if (carrier && profile?.role !== 'carrier') {
    const { createServiceClient } = await import('@/lib/db')
    await createServiceClient()
      .from('profiles')
      .update({ role: 'carrier' })
      .eq('id', user.id)
  }

  const checklist = carrier ? await loadChecklist(user.id) : null
  const profileComplete = checklist?.complete
  const reviewMeta =
    carrier?.application_status === 'rejected'
      ? await getCarrierReviewMeta(user.id)
      : null

  const status = carrier?.application_status
  const displayName =
    carrier?.public_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
    'Carrier'
  const avatarSrc = profile?.avatar_url || carrier?.photos?.[0] || null
  const percent = checklist?.percent ?? 0

  const analytics =
    status === 'active'
      ? await loadCarrierAnalytics(user.id)
      : null

  return (
    <div className="pb-4">
      <div className="mb-5 sm:mb-8 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <CarrierAvatarUpload
            src={avatarSrc}
            name={displayName}
            percent={percent}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">
                  {displayName}
                </h1>
                <p className="text-sm text-gray-500">
                  Carrier dashboard · {percent}% complete
                </p>
              </div>
              <Link
                href="/dashboard/carrier/wallet"
                className="shrink-0 rounded-xl bg-gray-900 px-3 py-2.5 text-sm font-semibold text-white active:scale-[0.98]"
              >
                ${Number(carrier?.wallet_balance ?? 0).toFixed(2)}
              </Link>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {status && (
                <span
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                    status === 'active'
                      ? 'bg-green-100 text-green-700'
                      : status === 'pending'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                  }`}
                >
                  {status === 'active' && 'Approved'}
                  {status === 'pending' && 'Pending review'}
                  {status === 'rejected' && 'Rejected'}
                </span>
              )}
              {!profileComplete && (
                <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-orange-100 text-orange-800">
                  Profile incomplete
                </span>
              )}
              <Link
                href={`/carrier/${user.id}`}
                className="text-xs sm:text-sm text-blue-600 hover:underline"
              >
                Public profile →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {!profileComplete && (
        <div className="mb-5 rounded-xl border border-orange-200 bg-orange-50 p-4 sm:p-5">
          <p className="text-sm font-semibold text-orange-950">
            Complete your profile before approval
          </p>
          <p className="mt-1 text-sm text-orange-900 leading-relaxed">
            Upload your photo, documents, and finish every checklist step.
            Admins cannot activate your account until this hits 100%.
          </p>
          <Link
            href="/dashboard/carrier/settings"
            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-lg bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Complete profile &amp; upload documents
          </Link>
        </div>
      )}

      {status === 'rejected' && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 sm:p-5">
          <p className="text-sm font-semibold text-red-800">Application rejected</p>
          {reviewMeta?.rejection_reason && (
            <p className="mt-1 text-sm text-red-700">
              Reason: {reviewMeta.rejection_reason}
            </p>
          )}
          <p className="mt-2 text-sm text-red-700">
            Fix the issues, complete your profile, then resubmit.
          </p>
          <Link
            href="/dashboard/carrier/settings"
            className="mt-2 inline-block text-sm font-medium text-teal-700 hover:underline"
          >
            Open settings →
          </Link>
          {profileComplete ? (
            <div className="mt-3">
              <ResubmitButton />
            </div>
          ) : (
            <p className="mt-2 text-xs text-red-600">
              Resubmit unlocks after all checklist items are complete.
            </p>
          )}
        </div>
      )}

      <ProfileChecklist
        checklist={checklist}
        intro={
          !profileComplete
            ? 'Tap Fill on any missing step — it opens the exact settings section.'
            : status === 'pending'
              ? 'Profile looks complete. Waiting for admin review.'
              : undefined
        }
      />

      {status === 'active' && profileComplete ? <QuickActions /> : null}

      {status === 'active' && analytics ? (
        <CarrierDashboardCharts {...analytics} />
      ) : null}

      {status === 'active' && !profileComplete ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Your account was approved earlier, but your checklist is incomplete.
          Finish documents in{' '}
          <Link href="/dashboard/carrier/settings" className="font-semibold underline">
            Settings
          </Link>{' '}
          before quoting.
        </div>
      ) : status !== 'active' ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 leading-relaxed">
          Jobs, quotes, bookings, and wallet unlock after your profile is complete
          <strong> and </strong> an admin approves you. Start in{' '}
          <Link href="/dashboard/carrier/settings" className="font-semibold underline">
            Settings
          </Link>
          .
        </div>
      ) : null}

      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6">
        <h2 className="font-semibold text-gray-800 mb-4">Your profile</h2>
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-400 text-xs">Name</p>
            <p className="text-gray-700 font-medium">
              {profile?.first_name} {profile?.last_name}
            </p>
          </div>
          <div>
            <p className="text-gray-400 text-xs">City</p>
            <p className="text-gray-700 font-medium">{carrier?.city || '—'}</p>
          </div>
          <div>
            <p className="text-gray-400 text-xs">Services</p>
            <p className="text-gray-700 font-medium break-words">
              {carrier?.service_categories?.join(', ') || '—'}
            </p>
          </div>
          <div>
            <p className="text-gray-400 text-xs">Payment methods</p>
            <p className="text-gray-700 font-medium break-words">
              {carrier?.payment_methods?.join(', ') || '—'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
