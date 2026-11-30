import Link from 'next/link'
import { createServiceClient } from '@/lib/db'
import { connectMongo } from '@/lib/mongo'
import { Job } from '@/models/Job'
import { Quote } from '@/models/Quote'
import { Booking } from '@/models/Booking'
import { CarrierProfile } from '@/models/CarrierProfile'
import { WalletTransaction } from '@/models/WalletTransaction'
import {
  dayKeys,
  fillSeries,
  sinceDaysAgo,
  statusRows,
} from '@/lib/analytics-series'
import AdminDashboardCharts from './AdminDashboardCharts'

export default async function AdminOverview() {
  const supabase = createServiceClient()
  await connectMongo()

  const since = sinceDaysAgo(30)
  const keys = dayKeys(30)

  const [
    { count: totalJobs },
    { count: totalCarriers },
    { count: pendingCarriers },
    { count: totalBookings },
    { count: totalQuotes },
    { count: totalMembers },
    { count: acceptedQuotes },
    jobsByStatusAgg,
    bookingsByStatusAgg,
    carriersByStatusAgg,
    jobsTrendAgg,
    quotesTrendAgg,
    feesTrendAgg,
    feesTotalAgg,
    fees30Agg,
  ] = await Promise.all([
    supabase.from('jobs').select('*', { count: 'exact', head: true }),
    supabase.from('carrier_profiles').select('*', { count: 'exact', head: true }),
    supabase
      .from('carrier_profiles')
      .select('*', { count: 'exact', head: true })
      .eq('application_status', 'pending'),
    supabase.from('bookings').select('*', { count: 'exact', head: true }),
    supabase.from('quotes').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase
      .from('quotes')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'accepted'),
    Job.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    CarrierProfile.aggregate([
      { $group: { _id: '$application_status', n: { $sum: 1 } } },
    ]),
    Job.aggregate([
      { $match: { created_at: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
          n: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Quote.aggregate([
      { $match: { created_at: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
          n: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    WalletTransaction.aggregate([
      { $match: { type: 'fee_deduction', created_at: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
          amount: { $sum: '$amount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    WalletTransaction.aggregate([
      { $match: { type: 'fee_deduction' } },
      { $group: { _id: null, sum: { $sum: '$amount' } } },
    ]),
    WalletTransaction.aggregate([
      { $match: { type: 'fee_deduction', created_at: { $gte: since } } },
      { $group: { _id: null, sum: { $sum: '$amount' } } },
    ]),
  ])

  const totalEarnings = Number(feesTotalAgg[0]?.sum || 0)
  const jobsTrend = fillSeries(keys, jobsTrendAgg)
  const quotesTrend = fillSeries(keys, quotesTrendAgg)
  const feesTrend = fillSeries(keys, feesTrendAgg, {
    valueKey: 'amount',
    mapValue: (r) => Number(r.amount) || 0,
  })

  const jobsByDay = Object.fromEntries(jobsTrend.map((r) => [r.date, r.n || 0]))
  const quotesByDay = Object.fromEntries(
    quotesTrend.map((r) => [r.date, r.n || 0]),
  )
  const activityTrend = keys.map((k) => ({
    date: k,
    label: k.slice(5),
    fullLabel: new Date(`${k}T12:00:00`).toLocaleDateString('en-NZ', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }),
    jobs: jobsByDay[k] || 0,
    quotes: quotesByDay[k] || 0,
  }))

  const jobs30 = jobsTrend.reduce((s, r) => s + (r.n || 0), 0)
  const quotes30 = quotesTrend.reduce((s, r) => s + (r.n || 0), 0)
  const winRate =
    (totalQuotes ?? 0) > 0
      ? Math.round(((acceptedQuotes ?? 0) / totalQuotes) * 100)
      : 0

  const stats = [
    { label: 'Total Jobs', value: totalJobs ?? 0 },
    { label: 'Total Quotes', value: totalQuotes ?? 0 },
    { label: 'Total Bookings', value: totalBookings ?? 0 },
    { label: 'Members', value: totalMembers ?? 0 },
    { label: 'Carriers', value: totalCarriers ?? 0 },
    {
      label: 'Pending Approvals',
      value: pendingCarriers ?? 0,
      highlight: (pendingCarriers ?? 0) > 0,
    },
    {
      label: 'Platform Earnings',
      value: `$${totalEarnings.toFixed(2)}`,
      highlight: true,
      green: true,
    },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Overview</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Live marketplace health — hover charts for day-level detail.
          </p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`rounded-xl border p-4 sm:p-5 ${
              s.green
                ? 'border-emerald-200 bg-emerald-50'
                : s.highlight && typeof s.value === 'number' && s.value > 0
                  ? 'border-amber-300 bg-amber-50'
                  : 'border-zinc-200 bg-white'
            }`}
          >
            <p
              className={`text-xl font-bold sm:text-2xl ${s.green ? 'text-emerald-700' : 'text-zinc-900'}`}
            >
              {s.value}
            </p>
            <p className="mt-1 text-xs text-zinc-500 sm:text-sm">{s.label}</p>
          </div>
        ))}
      </div>

      {(pendingCarriers ?? 0) > 0 && (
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
        jobsByStatus={statusRows(jobsByStatusAgg, [
          'open',
          'quoted',
          'booked',
          'completed',
          'cancelled',
        ])}
        bookingsByStatus={statusRows(bookingsByStatusAgg, [
          'confirmed',
          'completed',
          'cancelled',
        ])}
        carriersByStatus={statusRows(carriersByStatusAgg, [
          'pending',
          'active',
          'rejected',
        ])}
        jobsTrend={jobsTrend}
        quotesTrend={quotesTrend}
        feesTrend={feesTrend}
        activityTrend={activityTrend}
        summary={{
          jobs30,
          quotes30,
          fees30: Number(fees30Agg[0]?.sum || 0),
          winRate,
        }}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            href: '/admin/carriers',
            title: 'Manage Carriers',
            desc: 'Approve or reject applications',
            icon: '🚚',
          },
          {
            href: '/admin/members',
            title: 'All Members',
            desc: 'Customers and carriers',
            icon: '👥',
          },
          {
            href: '/admin/jobs',
            title: 'All Jobs',
            desc: 'Monitor job requests',
            icon: '📦',
          },
          {
            href: '/admin/transactions',
            title: 'Transactions',
            desc: 'View all wallet activity',
            icon: '💰',
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-zinc-200 bg-white p-5 transition-all hover:border-teal-400 hover:shadow-sm"
          >
            <p className="mb-2 text-2xl">{item.icon}</p>
            <p className="text-sm font-semibold text-zinc-800">{item.title}</p>
            <p className="mt-1 text-xs text-zinc-400">{item.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
