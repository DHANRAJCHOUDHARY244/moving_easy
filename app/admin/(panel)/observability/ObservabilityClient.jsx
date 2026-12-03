'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  Database,
  RefreshCw,
  Server,
  Wifi,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiGet } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { CHART } from '@/components/analytics/chart-theme'
import {
  AdminOpsGhostButton,
  AdminOpsHero,
  AdminOpsPanel,
  AdminOpsShell,
} from '../_ui/AdminOpsChrome'

const STATUS_COLORS = {
  '2xx': CHART.emerald,
  '3xx': CHART.sky,
  '4xx': CHART.amber,
  '5xx': CHART.rose,
}

const METHOD_COLORS = {
  GET: CHART.teal,
  POST: CHART.sky,
  PUT: CHART.amber,
  PATCH: '#8b5cf6',
  DELETE: CHART.rose,
}

const ACTION_COLORS = [
  CHART.teal,
  CHART.sky,
  CHART.amber,
  CHART.emerald,
  CHART.rose,
  '#8b5cf6',
  '#06b6d4',
  '#f97316',
]

function formatBytes(n) {
  if (!n && n !== 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let v = n
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i += 1
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

function tipStyle() {
  return {
    borderRadius: 12,
    border: '1px solid #ccfbf1',
    background: '#fff',
    fontSize: 12,
    boxShadow: '0 8px 24px -12px rgba(13,148,136,0.35)',
  }
}

function StatusChip({ ok, label, icon: Icon }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
        ok
          ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
          : 'bg-rose-50 text-rose-800 ring-rose-200'
      }`}
    >
      {Icon ? <Icon size={12} /> : null}
      <span
        className={`admin-ops-live-dot h-1.5 w-1.5 rounded-full ${
          ok ? 'bg-emerald-500' : 'bg-rose-500'
        }`}
      />
      {label}
    </span>
  )
}

function statusTone(status) {
  if (status >= 500) return 'text-rose-600'
  if (status >= 400) return 'text-amber-600'
  return 'text-emerald-700'
}

function CompactChart({ title, subtitle, action, children, className = '' }) {
  return (
    <AdminOpsPanel
      title={title}
      subtitle={subtitle}
      action={action}
      className={className}
    >
      {children}
    </AdminOpsPanel>
  )
}

function EmptyChart({ label = 'Waiting for traffic…' }) {
  return (
    <div className="flex h-[140px] items-center justify-center text-xs text-slate-400">
      {label}
    </div>
  )
}

function RequestCards({ rows }) {
  return (
    <div className="space-y-2 md:hidden">
      {rows.map((row) => (
        <div
          key={`${row.requestId}-${row.ts}`}
          className="rounded-xl border border-teal-100 bg-white p-3 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-sm font-bold tabular-nums ${statusTone(row.status)}`}>
              {row.status}
            </span>
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
              {row.method}
            </span>
            <span className="ml-auto text-xs font-semibold tabular-nums text-slate-500">
              {row.ms}ms
            </span>
          </div>
          <p className="mt-1.5 truncate font-mono text-[11px] text-slate-500">
            {row.path}
          </p>
          <p className="mt-1 text-[10px] text-slate-400">
            {row.ts ? new Date(row.ts).toLocaleTimeString() : '—'}
          </p>
        </div>
      ))}
    </div>
  )
}

function RequestTable({ rows }) {
  return (
    <div className="hidden max-h-[18rem] overflow-auto rounded-xl ring-1 ring-teal-100 md:block">
      <table className="min-w-full text-xs">
        <thead className="sticky top-0 bg-teal-50/95 text-left text-teal-800 backdrop-blur">
          <tr>
            <th className="px-3 py-2 font-semibold">Status</th>
            <th className="px-3 py-2 font-semibold">Method</th>
            <th className="px-3 py-2 font-semibold">Path</th>
            <th className="px-3 py-2 font-semibold">ms</th>
            <th className="px-3 py-2 font-semibold">Time</th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {rows.map((row) => (
            <tr
              key={`${row.requestId}-${row.ts}`}
              className="border-t border-teal-50 transition hover:bg-teal-50/40"
            >
              <td className={`px-3 py-1.5 font-semibold tabular-nums ${statusTone(row.status)}`}>
                {row.status}
              </td>
              <td className="px-3 py-1.5 font-medium text-slate-700">{row.method}</td>
              <td className="max-w-[280px] truncate px-3 py-1.5 font-mono text-slate-500">
                {row.path}
              </td>
              <td className="px-3 py-1.5 tabular-nums text-slate-500">{row.ms}</td>
              <td className="whitespace-nowrap px-3 py-1.5 text-slate-400">
                {row.ts ? new Date(row.ts).toLocaleTimeString() : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function AuditCards({ items, labelKey }) {
  return (
    <div className="space-y-2 md:hidden">
      {items.map((item, i) => (
        <div
          key={String(item[labelKey])}
          className="flex items-center justify-between rounded-xl border border-teal-100 bg-white px-3 py-2.5"
        >
          <span className="flex items-center gap-2 truncate text-sm text-slate-700">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: ACTION_COLORS[i % ACTION_COLORS.length] }}
            />
            <span className="truncate font-medium">{item[labelKey]}</span>
          </span>
          <span className="tabular-nums text-sm font-semibold text-slate-800">
            {item.count}
          </span>
        </div>
      ))}
    </div>
  )
}

function AuditTable({ items, labelKey, header }) {
  return (
    <div className="hidden overflow-hidden rounded-xl ring-1 ring-teal-100 md:block">
      <table className="min-w-full text-xs">
        <thead className="bg-teal-50/80 text-left text-teal-800">
          <tr>
            <th className="px-3 py-2 font-semibold">{header}</th>
            <th className="px-3 py-2 text-right font-semibold">Count</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr
              key={String(item[labelKey])}
              className="border-t border-teal-50 hover:bg-teal-50/30"
            >
              <td className="px-3 py-1.5">
                <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: ACTION_COLORS[i % ACTION_COLORS.length] }}
                  />
                  {item[labelKey]}
                </span>
              </td>
              <td className="px-3 py-1.5 text-right font-semibold tabular-nums text-slate-800">
                {item.count}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ObservabilityClient({ initial }) {
  const { data, isFetching, refetch, dataUpdatedAt, error } = useQuery({
    queryKey: queryKeys.admin.observability,
    queryFn: () => apiGet('/api/admin/observability'),
    initialData: initial || undefined,
    refetchInterval: 10_000,
  })

  const charts = useMemo(() => {
    if (!data) return null
    const recent = data.http?.recent || []
    const http = data.http?.last15m || {}
    const audit = data.audit || {}
    const proc = data.process || {}

    // Latency timeline: bucket recent samples into ~12 buckets (oldest→newest)
    const chronological = [...recent].reverse().slice(-48)
    const latencySeries = chronological.map((s, i) => ({
      i: i + 1,
      ms: Number(s.ms) || 0,
      status: s.status,
      label: s.ts ? new Date(s.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : `#${i + 1}`,
    }))

    const statusRows = Object.entries(http.byStatus || {}).map(([name, value]) => ({
      name,
      value: Number(value) || 0,
    }))

    const methodMap = {}
    for (const s of recent) {
      const m = s.method || 'GET'
      methodMap[m] = (methodMap[m] || 0) + 1
    }
    const methodRows = Object.entries(methodMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    const pathMap = {}
    for (const s of recent) {
      const p = (s.path || '/').split('?')[0]
      const short = p.length > 36 ? `${p.slice(0, 34)}…` : p
      pathMap[short] = (pathMap[short] || 0) + 1
    }
    const topPaths = Object.entries(pathMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)

    const actionRows = (audit.byAction || []).map((r) => ({
      name: r.action,
      value: r.count,
      count: r.count,
      action: r.action,
    }))
    const entityRows = (audit.byEntity || []).map((r) => ({
      name: r.entity,
      value: r.count,
      count: r.count,
      entity: r.entity,
    }))

    const heapUsed = proc.memory?.heapUsed || 0
    const heapTotal = proc.memory?.heapTotal || 1
    const rss = proc.memory?.rss || 0
    const memoryRows = [
      { name: 'Heap used', value: Math.round(heapUsed / 1024 / 1024) },
      { name: 'Heap free', value: Math.max(0, Math.round((heapTotal - heapUsed) / 1024 / 1024)) },
      { name: 'RSS', value: Math.round(rss / 1024 / 1024) },
    ]

    return {
      recent: recent.slice(0, 40),
      latencySeries,
      statusRows,
      methodRows,
      topPaths,
      actionRows,
      entityRows,
      memoryRows,
      heapPct: Math.min(100, Math.round((heapUsed / heapTotal) * 100)),
    }
  }, [data])

  if (!data && error) {
    return (
      <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        Could not load observability: {error.message}
      </p>
    )
  }

  if (!data || !charts) {
    return <p className="text-sm text-slate-500">Loading live metrics…</p>
  }

  const proc = data.process || {}
  const mongo = data.mongo || {}
  const socket = data.socket || {}
  const http = data.http?.last15m || {}
  const audit = data.audit || {}
  const retentionHours = audit.retentionHours ?? audit.hours ?? 6

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Live ops"
        title="Observability"
        live
        description="Compact live graphs for API speed, health, and activity."
        actions={
          <AdminOpsGhostButton type="button" onClick={() => refetch()}>
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            Refresh
          </AdminOpsGhostButton>
        }
        stats={[
          { label: 'Req · 15m', value: http.count ?? 0 },
          { label: 'p95', value: `${http.p95Ms ?? 0}ms` },
          { label: `Audit · ${retentionHours}h`, value: audit.total ?? 0 },
          {
            label: 'Sockets',
            value: socket.attached ? socket.sockets ?? 0 : 'off',
          },
        ]}
      />

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <StatusChip
          ok={!!data.ok}
          label={data.ok ? 'Healthy' : 'Degraded'}
          icon={Activity}
        />
        <StatusChip
          ok={!!mongo.ok}
          label={`Mongo ${mongo.pingMs != null ? `${mongo.pingMs}ms` : mongo.state || '?'}`}
          icon={Database}
        />
        <StatusChip
          ok={!!socket.attached}
          label={socket.attached ? `${socket.sockets} sockets` : 'Sockets off'}
          icon={Wifi}
        />
        <StatusChip
          ok
          label={`${Math.floor((proc.uptimeSec || 0) / 3600)}h up · ${formatBytes(proc.memory?.rss)}`}
          icon={Server}
        />
        <span className="ml-auto text-[10px] font-medium text-slate-400">
          {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : '—'}
        </span>
      </div>

      {/* Graph grid — dense */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CompactChart
          title="Latency stream"
          subtitle="Recent request ms"
          className="sm:col-span-2"
        >
          {charts.latencySeries.length < 2 ? (
            <EmptyChart />
          ) : (
            <div className="h-[150px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={charts.latencySeries}
                  margin={{ top: 6, right: 6, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="latFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART.teal} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={CHART.teal} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="i" hide />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    width={36}
                    unit="ms"
                  />
                  <Tooltip
                    contentStyle={tipStyle()}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.label || 'Request'
                    }
                    formatter={(v) => [`${v} ms`, 'Latency']}
                  />
                  <Area
                    type="monotone"
                    dataKey="ms"
                    stroke={CHART.teal}
                    strokeWidth={2}
                    fill="url(#latFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CompactChart>

        <CompactChart title="HTTP status" subtitle="Last 15 minutes">
          {!charts.statusRows.length ? (
            <EmptyChart />
          ) : (
            <div className="flex h-[150px] items-center gap-2">
              <div className="h-full w-[48%]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.statusRows}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={36}
                      outerRadius={54}
                      paddingAngle={2}
                      stroke="#fff"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {charts.statusRows.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={STATUS_COLORS[entry.name] || CHART.slate}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tipStyle()} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-[52%] space-y-1.5 text-[11px]">
                {charts.statusRows.map((row) => (
                  <li key={row.name} className="flex justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          background: STATUS_COLORS[row.name] || CHART.slate,
                        }}
                      />
                      {row.name}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-800">
                      {row.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CompactChart>

        <CompactChart title="Methods" subtitle="Sample mix">
          {!charts.methodRows.length ? (
            <EmptyChart />
          ) : (
            <div className="h-[150px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.methodRows}
                  margin={{ top: 6, right: 4, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    width={28}
                  />
                  <Tooltip contentStyle={tipStyle()} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                    {charts.methodRows.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={METHOD_COLORS[entry.name] || CHART.teal}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CompactChart>
      </div>

      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <CompactChart
          title="Top paths"
          subtitle="Hottest routes in the buffer"
          className="lg:col-span-1"
        >
          {!charts.topPaths.length ? (
            <EmptyChart />
          ) : (
            <div className="h-[160px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={charts.topPaths}
                  margin={{ top: 0, right: 8, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={88}
                    tick={{ fontSize: 9, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tipStyle()} />
                  <Bar
                    dataKey="value"
                    fill={CHART.sky}
                    radius={[0, 6, 6, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CompactChart>

        <CompactChart
          title={`Audit actions · ${retentionHours}h`}
          subtitle={`${audit.total ?? 0} events retained`}
        >
          {!charts.actionRows.length ? (
            <EmptyChart label="No audit events yet" />
          ) : (
            <>
              <div className="mb-2 h-[120px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={charts.actionRows}
                    margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 9, fill: '#64748b' }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={36}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: '#94a3b8' }}
                      width={28}
                    />
                    <Tooltip contentStyle={tipStyle()} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                      {charts.actionRows.map((_, i) => (
                        <Cell key={i} fill={ACTION_COLORS[i % ACTION_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <AuditCards items={charts.actionRows} labelKey="action" />
              <AuditTable
                items={charts.actionRows}
                labelKey="action"
                header="Action"
              />
            </>
          )}
        </CompactChart>

        <CompactChart title="Busy entities" subtitle="Where writes clustered">
          {!charts.entityRows.length ? (
            <EmptyChart label="No entity activity" />
          ) : (
            <>
              <div className="mb-2 h-[120px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={charts.entityRows.slice(0, 6)}
                    margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 9, fill: '#64748b' }}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                      height={40}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: '#94a3b8' }}
                      width={28}
                    />
                    <Tooltip contentStyle={tipStyle()} />
                    <Bar
                      dataKey="value"
                      fill={CHART.amber}
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <AuditCards items={charts.entityRows} labelKey="entity" />
              <AuditTable
                items={charts.entityRows}
                labelKey="entity"
                header="Entity"
              />
            </>
          )}
        </CompactChart>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <CompactChart
          title="Memory"
          subtitle={`Heap ${charts.heapPct}% · Node ${proc.node || ''}`}
        >
          <div className="h-[140px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={charts.memoryRows}
                margin={{ top: 6, right: 4, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  width={32}
                  unit="MB"
                />
                <Tooltip
                  contentStyle={tipStyle()}
                  formatter={(v) => [`${v} MB`, '']}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {charts.memoryRows.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.name === 'Heap used'
                          ? CHART.teal
                          : entry.name === 'RSS'
                            ? CHART.sky
                            : '#99f6e4'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded-lg bg-teal-50 px-2 py-1.5 ring-1 ring-teal-100">
              <p className="text-slate-500">Avg</p>
              <p className="font-semibold text-slate-800">{http.avgMs ?? 0}ms</p>
            </div>
            <div className="rounded-lg bg-amber-50 px-2 py-1.5 ring-1 ring-amber-100">
              <p className="text-slate-500">4xx</p>
              <p className="font-semibold text-slate-800">{http.errors4xx ?? 0}</p>
            </div>
            <div className="rounded-lg bg-rose-50 px-2 py-1.5 ring-1 ring-rose-100">
              <p className="text-slate-500">5xx</p>
              <p className="font-semibold text-slate-800">{http.errors5xx ?? 0}</p>
            </div>
          </div>
        </CompactChart>

        <CompactChart
          title="Recent requests"
          subtitle="Cards on phone · table on desktop"
          className="lg:col-span-2"
          action={
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-700 ring-1 ring-teal-100">
              live
            </span>
          }
        >
          {!charts.recent.length ? (
            <EmptyChart label="No samples yet — hit any API to fill this stream." />
          ) : (
            <>
              <RequestCards rows={charts.recent} />
              <RequestTable rows={charts.recent} />
            </>
          )}
        </CompactChart>
      </div>
    </AdminOpsShell>
  )
}
