import Link from 'next/link'
import { Activity, Headphones, ScrollText } from 'lucide-react'
import { serverApiJson } from '@/lib/server-api'
import AdminDashboardCharts from './AdminDashboardCharts'
import {
  AdminOpsGhostButton,
  AdminOpsHero,
  AdminOpsShell,
} from './_ui/AdminOpsChrome'
import LiveAdminsStrip from '@/components/support/LiveAdminsStrip'
import LiveOnlineUsers from '@/components/admin/LiveOnlineUsers'

export default async function AdminOverview() {
  const data = await serverApiJson('/api/pages/admin-overview')

  const {
    stats: statsBlock,
    jobsByStatus,
    bookingsByStatus,
    carriersByStatus,
    jobsTrend,
    quotesTrend,
    feesTrend,
    activityTrend,
    summary,
  } = data

  const totalJobs = statsBlock?.totalJobs ?? 0
  const totalQuotes = statsBlock?.totalQuotes ?? 0
  const totalBookings = statsBlock?.totalBookings ?? 0
  const totalMembers = statsBlock?.totalMembers ?? 0
  const totalCarriers = statsBlock?.totalCarriers ?? 0
  const pendingCarriers = statsBlock?.pendingCarriers ?? 0
  const totalEarnings = statsBlock?.totalEarnings ?? 0
  const acceptedQuotes = statsBlock?.acceptedQuotes ?? 0

  const winRate = summary?.winRate ?? 0

  const stats = [
    { label: 'Total Jobs', value: totalJobs },
    { label: 'Total Quotes', value: totalQuotes },
    { label: 'Total Bookings', value: totalBookings },
    { label: 'Members', value: totalMembers },
    { label: 'Carriers', value: totalCarriers },
    {
      label: 'Pending Approvals',
      value: pendingCarriers,
      highlight: pendingCarriers > 0,
    },
    {
      label: 'Platform Earnings',
      value: `$${Number(totalEarnings).toFixed(2)}`,
      highlight: true,
      green: true,
    },
  ]

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Welcome back"
        title="Overview"
        description="A friendly snapshot of your marketplace — jobs, quotes, fees, and carrier approvals at a glance."
        actions={
          <>
            <AdminOpsGhostButton as={Link} href="/admin/support">
              <Headphones size={16} />
              Support inbox
            </AdminOpsGhostButton>
            <AdminOpsGhostButton as={Link} href="/admin/audit">
              <ScrollText size={16} />
              Audit trail
            </AdminOpsGhostButton>
            <AdminOpsGhostButton as={Link} href="/admin/observability">
              <Activity size={16} />
              Platform health
            </AdminOpsGhostButton>
          </>
        }
        stats={[
          { label: 'Jobs', value: totalJobs },
          { label: 'Bookings', value: totalBookings },
          { label: 'Pending carriers', value: pendingCarriers },
          {
            label: 'Earnings',
            value: `$${Number(totalEarnings).toFixed(0)}`,
          },
        ]}
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <LiveAdminsStrip title="Admins online right now" />
        <LiveOnlineUsers title="Everyone online" />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${
              s.green
                ? 'border-emerald-200 bg-emerald-50'
                : s.highlight && typeof s.value === 'number' && s.value > 0
                  ? 'border-amber-200 bg-amber-50'
                  : 'border-teal-100 bg-white'
            }`}
          >
            <p
              className={`text-xl font-bold tracking-tight sm:text-2xl ${s.green ? 'text-emerald-700' : 'text-slate-800'}`}
            >
              {s.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">{s.label}</p>
          </div>
        ))}
      </div>

      {pendingCarriers > 0 && (
        <Link
          href="/admin/carriers?status=pending"
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 transition-colors hover:border-amber-400"
        >
          <div>
            <p className="text-sm font-semibold text-amber-900">
              {pendingCarriers} carrier application
              {pendingCarriers === 1 ? '' : 's'} awaiting review
            </p>
            <p className="mt-0.5 text-xs text-amber-700">
              Open pending requests to view full details and approve or reject
            </p>
          </div>
          <span className="whitespace-nowrap text-sm font-semibold text-amber-800">
            Review →
          </span>
        </Link>
      )}

      <AdminDashboardCharts
        jobsByStatus={jobsByStatus ?? []}
        bookingsByStatus={bookingsByStatus ?? []}
        carriersByStatus={carriersByStatus ?? []}
        jobsTrend={jobsTrend}
        quotesTrend={quotesTrend}
        feesTrend={feesTrend}
        activityTrend={activityTrend}
        summary={{
          jobs30: summary?.jobs30 ?? 0,
          quotes30: summary?.quotes30 ?? 0,
          fees30: summary?.fees30 ?? 0,
          winRate,
        }}
      />

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            href: '/admin/carriers',
            title: 'Manage Carriers',
            desc: 'Approve or reject applications',
          },
          {
            href: '/admin/members',
            title: 'All Members',
            desc: 'Customers and carriers',
          },
          {
            href: '/admin/jobs',
            title: 'All Jobs',
            desc: 'Monitor job requests',
          },
          {
            href: '/admin/transactions',
            title: 'Transactions',
            desc: 'View all wallet activity',
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-2xl border border-teal-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
          >
            <p className="text-sm font-semibold text-slate-800 group-hover:text-teal-700">
              {item.title}
            </p>
            <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
            <span className="mt-3 inline-block text-xs font-semibold text-teal-700 opacity-0 transition group-hover:opacity-100">
              Open →
            </span>
          </Link>
        ))}
      </div>
    </AdminOpsShell>
  )
}