'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Headphones,
  Clock,
  Star,
  Users,
  AlertTriangle,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiGet } from '@/lib/api/client'
import { CHART } from '@/components/analytics/chart-theme'
import {
  AdminOpsGhostButton,
  AdminOpsHero,
  AdminOpsPanel,
  AdminOpsShell,
} from '../../_ui/AdminOpsChrome'

function tipStyle() {
  return {
    borderRadius: 12,
    border: '1px solid #ccfbf1',
    background: '#fff',
    fontSize: 12,
    boxShadow: '0 8px 24px -12px rgba(13,148,136,0.35)',
  }
}

export default function SupportOpsClient({ initial = null }) {
  const { data, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'support', 'ops'],
    queryFn: () => apiGet('/api/admin/support/ops'),
    initialData: initial || undefined,
    refetchInterval: 15_000,
  })

  const snap = data || initial || {}
  const series = snap.series || []

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Support ops"
        title="Desk performance"
        description="First-response time, SLA pressure, and CSAT across the live support desk."
        live={snap.agentsOnline > 0}
        stats={[
          { label: 'Open', value: snap.open ?? '—' },
          { label: 'Unassigned', value: snap.unassigned ?? '—' },
          {
            label: 'Avg FRT',
            value:
              snap.frt?.avgMinutes != null
                ? `${snap.frt.avgMinutes}m`
                : '—',
          },
          {
            label: 'CSAT',
            value: snap.csat?.avg != null ? snap.csat.avg.toFixed(1) : '—',
          },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/support"
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
            >
              <ArrowLeft size={12} /> Inbox
            </Link>
            <AdminOpsGhostButton onClick={() => refetch()}>
              Refresh{isFetching ? '…' : ''}
            </AdminOpsGhostButton>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { label: 'Open', count: snap.open ?? 0, href: '/admin/support?status=open' },
          { label: 'Unassigned', count: snap.unassigned ?? 0, href: '/admin/support?status=open' },
          { label: 'Breached', count: snap.sla?.breached ?? 0, href: '/admin/support?status=open' },
          { label: 'Due soon', count: snap.sla?.dueSoon ?? 0, href: '/admin/support?status=open' },
          { label: 'Closed 7d', count: snap.closedLast7d ?? 0, href: '/admin/support?status=closed' },
          {
            label: 'CSAT ratings',
            count: snap.csat?.count ?? 0,
            href: '/admin/support?status=closed',
          },
        ].map((chip) => (
          <Link
            key={chip.label}
            href={chip.href}
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-100 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50"
          >
            {chip.label}
            <span className="min-w-[1.25rem] rounded-full bg-teal-100 px-1.5 py-0.5 text-center text-[10px] font-bold tabular-nums text-teal-800">
              {chip.count}
            </span>
          </Link>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Headphones}
          label="Agents online"
          value={snap.agentsOnline ?? 0}
          tone="teal"
        />
        <MetricCard
          icon={AlertTriangle}
          label="SLA breached"
          value={snap.sla?.breached ?? 0}
          tone="rose"
          hint={`${snap.sla?.dueSoon ?? 0} due soon`}
        />
        <MetricCard
          icon={Clock}
          label="P50 FRT (7d)"
          value={
            snap.frt?.p50Minutes != null ? `${snap.frt.p50Minutes}m` : '—'
          }
          tone="sky"
          hint={`${snap.frt?.sampleSize ?? 0} samples`}
        />
        <MetricCard
          icon={Star}
          label="Ratings (all)"
          value={snap.csat?.count ?? 0}
          tone="amber"
          hint={`${snap.csat?.ratedLast7d ?? 0} in last 7d`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminOpsPanel
          title="Closed conversations"
          subtitle="Last 7 days"
        >
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(d) => String(d).slice(5)}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={tipStyle()} />
                <Bar
                  dataKey="closed"
                  name="Closed"
                  fill={CHART.teal}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminOpsPanel>

        <AdminOpsPanel title="CSAT trend" subtitle="Average score when rated">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="csatFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART.amber} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={CHART.amber} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(d) => String(d).slice(5)}
                />
                <YAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={tipStyle()} />
                <Area
                  type="monotone"
                  dataKey="avgCsat"
                  name="Avg CSAT"
                  stroke={CHART.amber}
                  fill="url(#csatFill)"
                  strokeWidth={2}
                  connectNulls
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </AdminOpsPanel>
      </div>

      <div className="mt-4">
        <AdminOpsPanel
          title="Queue health"
          subtitle="Live snapshot"
          action={
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Users size={12} /> Target FRT {snap.sla?.targetMinutes ?? 15}m
            </span>
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <StatBlock label="Open threads" value={snap.open ?? 0} />
            <StatBlock label="Closed (all time)" value={snap.closed ?? 0} />
            <StatBlock
              label="Closed last 7d"
              value={snap.closedLast7d ?? 0}
            />
          </div>
        </AdminOpsPanel>
      </div>
    </AdminOpsShell>
  )
}

function MetricCard({ icon: Icon, label, value, tone = 'teal', hint }) {
  const tones = {
    teal: 'from-teal-50 to-white ring-teal-100 text-teal-800',
    rose: 'from-rose-50 to-white ring-rose-100 text-rose-800',
    sky: 'from-sky-50 to-white ring-sky-100 text-sky-800',
    amber: 'from-amber-50 to-white ring-amber-100 text-amber-900',
  }
  return (
    <div
      className={`rounded-2xl bg-gradient-to-br p-4 ring-1 ${tones[tone] || tones.teal}`}
    >
      <div className="flex items-center gap-2 text-xs font-semibold opacity-80">
        <Icon size={14} />
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
        {value}
      </p>
      {hint ? <p className="mt-1 text-[11px] text-slate-500">{hint}</p> : null}
    </div>
  )
}

function StatBlock({ label, value }) {
  return (
    <div className="rounded-xl bg-teal-50/50 px-4 py-3 ring-1 ring-teal-100">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-800">
        {label}
      </p>
      <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  )
}
