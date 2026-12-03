'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  User,
  Shield,
  Truck,
  Package,
  CalendarCheck,
  Activity,
  ExternalLink,
} from 'lucide-react'
import MemberActions from './MemberActions'
import ApprovalButtons from '../carriers/ApprovalButtons'
import PaginatedItems from '@/components/PaginatedItems'

const STATUS_STYLES = {
  open: 'bg-blue-100 text-blue-700',
  quoted: 'bg-yellow-100 text-yellow-700',
  booked: 'bg-green-100 text-green-700',
  completed: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-red-100 text-red-600',
  confirmed: 'bg-green-100 text-green-700',
  pending: 'bg-yellow-100 text-yellow-700',
  active: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-600',
}

function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${className}`}
    >
      {children}
    </span>
  )
}

function Field({ label, value, mono = false }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
        {label}
      </p>
      <p
        className={`mt-1 text-sm text-zinc-800 break-words ${
          mono ? 'font-mono text-xs' : ''
        }`}
      >
        {value || '—'}
      </p>
    </div>
  )
}

function Panel({ title, description, children, action }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-zinc-900">{title}</h3>
          {description && (
            <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
          )}
        </div>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

function Empty({ children }) {
  return (
    <p className="py-8 text-center text-sm text-zinc-400">{children}</p>
  )
}

export default function MemberDetailTabs({
  memberId,
  profile,
  flags,
  carrier,
  jobs = [],
  bookingsAsCustomer = [],
  bookingsAsCarrier = [],
  walletTx = [],
  notifications = [],
  canManageAdmin = false,
  canManageLifecycle = false,
}) {
  const isCarrierRole = profile.role === 'carrier'
  const showCarrierTab = isCarrierRole || !!carrier

  const tabs = useMemo(() => {
    const list = [
      { id: 'overview', label: 'Overview', icon: User },
      { id: 'access', label: 'Access', icon: Shield },
    ]
    if (showCarrierTab) {
      list.push({ id: 'carrier', label: 'Carrier', icon: Truck })
    }
    list.push(
      { id: 'jobs', label: `Jobs (${jobs.length})`, icon: Package },
      {
        id: 'bookings',
        label: `Bookings (${bookingsAsCustomer.length + bookingsAsCarrier.length})`,
        icon: CalendarCheck,
      },
      { id: 'activity', label: 'Activity', icon: Activity },
    )
    return list
  }, [
    showCarrierTab,
    jobs.length,
    bookingsAsCustomer.length,
    bookingsAsCarrier.length,
  ])

  const [tab, setTab] = useState('overview')

  const name =
    [profile.first_name, profile.last_name].filter(Boolean).join(' ') ||
    carrier?.public_name ||
    'Member'

  return (
    <div className="space-y-4">
      {/* Sticky identity header */}
      <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-black text-zinc-900 sm:text-2xl">
              {name}
            </h1>
            <p className="mt-1 text-sm text-zinc-500 break-all">
              {profile.email || 'No email'}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge className="bg-zinc-100 text-zinc-700">
                {profile.role || 'customer'}
              </Badge>
              {profile.is_superadmin && (
                <Badge className="bg-amber-100 text-amber-800">superadmin</Badge>
              )}
              {(profile.is_admin || profile.is_superadmin) &&
                !profile.is_superadmin && (
                  <Badge className="bg-purple-100 text-purple-700">admin</Badge>
                )}
              <Badge
                className={
                  flags.is_active
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'
                }
              >
                {flags.is_active ? 'active' : 'deactivated'}
              </Badge>
              {profile.email_verified_at ? (
                <Badge className="bg-teal-100 text-teal-700">verified</Badge>
              ) : (
                <Badge className="bg-orange-100 text-orange-700">
                  unverified
                </Badge>
              )}
              {carrier?.application_status && (
                <Badge
                  className={
                    STATUS_STYLES[carrier.application_status] ||
                    'bg-zinc-100 text-zinc-600'
                  }
                >
                  carrier: {carrier.application_status}
                </Badge>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-right sm:min-w-[180px]">
            <div className="rounded-lg bg-zinc-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase text-zinc-400">
                Jobs
              </p>
              <p className="text-lg font-bold text-zinc-900">{jobs.length}</p>
            </div>
            <div className="rounded-lg bg-zinc-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase text-zinc-400">
                Bookings
              </p>
              <p className="text-lg font-bold text-zinc-900">
                {bookingsAsCustomer.length + bookingsAsCarrier.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <div className="inline-flex min-w-full gap-1 rounded-xl border border-zinc-200 bg-white p-1 sm:min-w-0">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-teal-50 hover:text-teal-800'
                }`}
              >
                <Icon size={14} />
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <Panel
            title="Profile"
            description="Identity and contact details for this account."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Member ID" value={memberId} mono />
              <Field label="First name" value={profile.first_name} />
              <Field label="Last name" value={profile.last_name} />
              <Field label="Email" value={profile.email} />
              <Field label="Phone" value={profile.phone} />
              <Field label="Date of birth" value={profile.date_of_birth} />
              <Field label="Timezone" value={profile.timezone} />
              <Field
                label="Joined"
                value={
                  profile.created_at
                    ? new Date(profile.created_at).toLocaleString('en-NZ')
                    : null
                }
              />
              <Field
                label="Email verified"
                value={
                  profile.email_verified_at
                    ? new Date(profile.email_verified_at).toLocaleString('en-NZ')
                    : 'Not verified'
                }
              />
            </div>
          </Panel>

          <Panel title="Account health" description="Lifecycle flags.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Status"
                value={flags.is_active ? 'Active' : 'Deactivated'}
              />
              <Field
                label="Must change password"
                value={flags.must_change_password ? 'Yes' : 'No'}
              />
              <Field
                label="Deactivated at"
                value={
                  flags.deactivated_at
                    ? new Date(flags.deactivated_at).toLocaleString('en-NZ')
                    : null
                }
              />
              <Field
                label="Deactivation reason"
                value={flags.deactivated_reason}
              />
            </div>
          </Panel>
        </div>
      )}

      {tab === 'access' && (
        <div className="space-y-4">
          <Panel
            title="Role & privileges"
            description="Change customer/carrier role and staff access."
          >
            <MemberActions
              key={[memberId, profile.role, profile.is_admin, flags.is_active].join(':')}
              memberId={memberId}
              role={profile.role}
              isAdmin={!!(profile.is_admin || profile.is_superadmin)}
              isSuperadmin={!!profile.is_superadmin}
              isActive={flags.is_active}
              canManageAdmin={canManageAdmin}
              canManageLifecycle={canManageLifecycle}
              embedded
            />
          </Panel>

          {!flags.is_active && flags.deactivated_reason && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <strong>Deactivated:</strong> {flags.deactivated_reason}
            </div>
          )}
        </div>
      )}

      {tab === 'carrier' && showCarrierTab && (
        <div className="space-y-4">
          {!carrier ? (
            <Panel title="Carrier profile">
              <Empty>
                No carrier profile yet. Switch role to Carrier in Access and
                save.
              </Empty>
            </Panel>
          ) : (
            <>
              <Panel
                title="Application"
                description="Carrier onboarding and approval controls."
                action={
                  <Link
                    href={`/admin/carriers/${memberId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Full review
                    <ExternalLink size={12} />
                  </Link>
                }
              >
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      className={
                        STATUS_STYLES[carrier.application_status] ||
                        'bg-zinc-100 text-zinc-600'
                      }
                    >
                      {carrier.application_status}
                    </Badge>
                    {typeof carrier.wallet_balance !== 'undefined' && (
                      <span className="text-sm font-semibold text-zinc-800">
                        Wallet ${Number(carrier.wallet_balance ?? 0).toFixed(2)}
                      </span>
                    )}
                  </div>
                  <ApprovalButtons
                    carrierId={carrier.id}
                    currentStatus={carrier.application_status}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Public name" value={carrier.public_name} />
                  <Field
                    label="Company"
                    value={carrier.legal_company_name}
                  />
                  <Field label="Phone" value={carrier.phone} />
                  <Field label="GST" value={carrier.gst_number} />
                  <Field
                    label="Company reg"
                    value={carrier.company_registration_number}
                  />
                  <Field
                    label="Location"
                    value={[carrier.city, carrier.region, carrier.postcode]
                      .filter(Boolean)
                      .join(', ')}
                  />
                  <Field
                    label="Categories"
                    value={(carrier.service_categories || []).join(', ')}
                  />
                  <Field
                    label="Cities"
                    value={(carrier.service_cities || []).join(', ')}
                  />
                  <Field
                    label="Rating"
                    value={
                      carrier.average_rating != null
                        ? `${Number(carrier.average_rating).toFixed(1)} (${carrier.total_reviews || 0} reviews)`
                        : null
                    }
                  />
                </div>
                {carrier.profile_description && (
                  <div className="mt-4 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700 whitespace-pre-wrap">
                    {carrier.profile_description}
                  </div>
                )}
              </Panel>
            </>
          )}
        </div>
      )}

      {tab === 'jobs' && (
        <Panel
          title="Customer jobs"
          description="Move requests posted by this member."
        >
          {!jobs.length ? (
            <Empty>No jobs posted.</Empty>
          ) : (
            <PaginatedItems items={jobs} resetKey="jobs">
              {(pageJobs) => (
                <ul className="divide-y divide-zinc-100">
                  {pageJobs.map((job) => (
                    <li key={job.id}>
                      <Link
                        href={`/admin/jobs/${job.id}`}
                        className="flex items-start justify-between gap-3 py-3 hover:bg-zinc-50/80 -mx-1 px-1 rounded-lg"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 capitalize">
                            {(job.type || 'job').replace(/_/g, ' ')}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500 truncate">
                            {[job.pickup_address, job.delivery_address]
                              .filter(Boolean)
                              .join(' → ') || '—'}
                          </p>
                          <p className="mt-1 text-[11px] text-zinc-400">
                            {job.created_at
                              ? new Date(job.created_at).toLocaleString('en-NZ')
                              : ''}
                          </p>
                        </div>
                        <Badge
                          className={
                            STATUS_STYLES[job.status] ||
                            'bg-zinc-100 text-zinc-600'
                          }
                        >
                          {job.status}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </PaginatedItems>
          )}
        </Panel>
      )}

      {tab === 'bookings' && (
        <div className="space-y-4">
          <Panel title="As customer" description="Bookings where this user hired a mover.">
            {!bookingsAsCustomer.length ? (
              <Empty>No customer bookings.</Empty>
            ) : (
              <PaginatedItems items={bookingsAsCustomer} resetKey="bookings-cust">
                {(pageRows) => (
                  <ul className="divide-y divide-zinc-100">
                    {pageRows.map((b) => (
                      <li
                        key={b.id}
                        className="flex items-start justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-800">
                            Booking {b.id.slice(0, 8)}…
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            Job {b.job_id?.slice(0, 8) || '—'} ·{' '}
                            {b.created_at
                              ? new Date(b.created_at).toLocaleDateString(
                                  'en-NZ',
                                )
                              : ''}
                          </p>
                        </div>
                        <Badge
                          className={
                            STATUS_STYLES[b.status] ||
                            'bg-zinc-100 text-zinc-600'
                          }
                        >
                          {b.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </PaginatedItems>
            )}
          </Panel>

          <Panel title="As carrier" description="Bookings this carrier was hired for.">
            {!bookingsAsCarrier.length ? (
              <Empty>No carrier bookings.</Empty>
            ) : (
              <PaginatedItems items={bookingsAsCarrier} resetKey="bookings-carrier">
                {(pageRows) => (
                  <ul className="divide-y divide-zinc-100">
                    {pageRows.map((b) => (
                      <li
                        key={b.id}
                        className="flex items-start justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-800">
                            Booking {b.id.slice(0, 8)}…
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            Job {b.job_id?.slice(0, 8) || '—'} ·{' '}
                            {b.created_at
                              ? new Date(b.created_at).toLocaleDateString(
                                  'en-NZ',
                                )
                              : ''}
                          </p>
                        </div>
                        <Badge
                          className={
                            STATUS_STYLES[b.status] ||
                            'bg-zinc-100 text-zinc-600'
                          }
                        >
                          {b.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </PaginatedItems>
            )}
          </Panel>
        </div>
      )}

      {tab === 'activity' && (
        <div className="space-y-4">
          <Panel
            title="Wallet transactions"
            description="Carrier wallet history for this member."
          >
            {!walletTx.length ? (
              <Empty>No wallet transactions.</Empty>
            ) : (
              <PaginatedItems items={walletTx} resetKey="wallet">
                {(pageTx) => (
                  <ul className="divide-y divide-zinc-100">
                    {pageTx.map((tx) => (
                      <li
                        key={tx.id}
                        className="flex items-start justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-800 capitalize">
                            {(tx.type || 'tx').replace(/_/g, ' ')}
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5 truncate">
                            {tx.description || '—'}
                          </p>
                          <p className="text-[11px] text-zinc-400 mt-1">
                            {tx.created_at
                              ? new Date(tx.created_at).toLocaleString('en-NZ')
                              : ''}
                          </p>
                        </div>
                        <p
                          className={`text-sm font-bold shrink-0 ${
                            tx.type === 'topup'
                              ? 'text-green-600'
                              : 'text-red-600'
                          }`}
                        >
                          {tx.type === 'topup' ? '+' : '-'}$
                          {Number(tx.amount || 0).toFixed(2)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </PaginatedItems>
            )}
          </Panel>

          <Panel
            title="Notifications"
            description="In-app notifications delivered to this user."
          >
            {!notifications.length ? (
              <Empty>No notifications.</Empty>
            ) : (
              <PaginatedItems items={notifications} resetKey="notifs">
                {(pageNotifs) => (
                  <ul className="divide-y divide-zinc-100">
                    {pageNotifs.map((n) => (
                      <li key={n.id} className="py-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-zinc-800">
                            {n.title || n.type}
                          </p>
                          <Badge
                            className={
                              n.is_read
                                ? 'bg-zinc-100 text-zinc-500'
                                : 'bg-teal-100 text-teal-700'
                            }
                          >
                            {n.is_read ? 'read' : 'unread'}
                          </Badge>
                        </div>
                        {n.content && (
                          <p className="mt-0.5 text-xs text-zinc-500 line-clamp-2">
                            {n.content}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-zinc-400">
                          {n.created_at
                            ? new Date(n.created_at).toLocaleString('en-NZ')
                            : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </PaginatedItems>
            )}
          </Panel>
        </div>
      )}
    </div>
  )
}
