'use client'

import { useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts'
import { CHART, money, niceLabel } from './chart-theme'
import ChartCard, { RangeTabs } from './ChartCard'

function tipStyle() {
  return {
    borderRadius: 12,
    border: `1px solid ${CHART.border}`,
    boxShadow: '0 8px 24px -12px rgba(0,0,0,0.18)',
    fontSize: 12,
  }
}

function Empty({ label = 'No data in this range yet' }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60">
      <p className="text-sm text-zinc-400">{label}</p>
    </div>
  )
}

function sliceSeries(series, days) {
  if (!Array.isArray(series) || !series.length) return []
  return series.slice(Math.max(0, series.length - days))
}

export function TrendAreaCard({
  title,
  subtitle,
  series = [],
  dataKey = 'n',
  color = CHART.teal,
  formatValue,
  defaultRange = 14,
}) {
  const [range, setRange] = useState(defaultRange)
  const data = useMemo(() => sliceSeries(series, range), [series, range])
  const total = data.reduce((s, r) => s + (Number(r[dataKey]) || 0), 0)
  const isMoney = dataKey === 'amount' || formatValue === 'money'

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      action={<RangeTabs value={range} onChange={setRange} />}
    >
      {!data.length ? (
        <Empty />
      ) : (
        <>
          <p className="mb-2 text-xs text-zinc-500">
            Period total{' '}
            <span className="font-semibold text-zinc-800">
              {isMoney ? money(total) : total}
            </span>
          </p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={`grad-${dataKey}-${color}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART.muted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: CHART.muted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                  tickFormatter={(v) => (isMoney ? `$${v}` : String(v))}
                />
                <Tooltip
                  contentStyle={tipStyle()}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.fullLabel || ''
                  }
                  formatter={(value) => [
                    isMoney ? money(value) : value,
                    isMoney ? 'Amount' : 'Count',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey={dataKey}
                  stroke={color}
                  strokeWidth={2.25}
                  fill={`url(#grad-${dataKey}-${color})`}
                  activeDot={{ r: 5, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </ChartCard>
  )
}

export function DualTrendCard({
  title,
  subtitle,
  series = [],
  lines = [],
  defaultRange = 14,
}) {
  const [range, setRange] = useState(defaultRange)
  const data = useMemo(() => sliceSeries(series, range), [series, range])

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      action={<RangeTabs value={range} onChange={setRange} />}
    >
      {!data.length ? (
        <Empty />
      ) : (
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: CHART.muted, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: CHART.muted, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={36}
              />
              <Tooltip
                contentStyle={tipStyle()}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullLabel || ''
                }
              />
              <Legend
                verticalAlign="top"
                height={28}
                iconType="circle"
                wrapperStyle={{ fontSize: 12 }}
              />
              {lines.map((line) => (
                <Line
                  key={line.key}
                  type="monotone"
                  dataKey={line.key}
                  name={line.name}
                  stroke={line.color}
                  strokeWidth={2.25}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}

export function StatusDonutCard({
  title,
  subtitle,
  rows = [],
  colorMap = {},
}) {
  const data = rows.filter((r) => (Number(r.value ?? r.n) || 0) > 0)
  const total = rows.reduce((s, r) => s + (Number(r.value ?? r.n) || 0), 0)

  return (
    <ChartCard title={title} subtitle={subtitle}>
      {!total ? (
        <Empty />
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="h-[200px] w-full max-w-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.length ? data : rows}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="#fff"
                  strokeWidth={2}
                >
                  {(data.length ? data : rows).map((entry) => (
                    <Cell
                      key={entry.label || entry.name}
                      fill={
                        colorMap[entry.label] ||
                        colorMap[entry.name] ||
                        CHART.slate
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tipStyle()}
                  formatter={(value, name) => [value, niceLabel(name)]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="w-full space-y-2">
            {rows.map((row) => {
              const val = Number(row.value ?? row.n) || 0
              const pct = total ? Math.round((val / total) * 100) : 0
              return (
                <li
                  key={row.label || row.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2 text-zinc-600">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          colorMap[row.label] || colorMap[row.name] || CHART.slate,
                      }}
                    />
                    <span className="truncate capitalize">
                      {niceLabel(row.name || row.label)}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums text-zinc-800">
                    <strong>{val}</strong>
                    <span className="ml-1 text-xs text-zinc-400">{pct}%</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </ChartCard>
  )
}

export function StatusBarsCard({ title, subtitle, rows = [], colorMap = {} }) {
  const data = rows.map((r) => ({
    ...r,
    name: niceLabel(r.name || r.label),
    value: Number(r.value ?? r.n) || 0,
  }))
  const has = data.some((d) => d.value > 0)

  return (
    <ChartCard title={title} subtitle={subtitle}>
      {!has ? (
        <Empty />
      ) : (
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 8, bottom: 4 }}
            >
              <CartesianGrid stroke={CHART.grid} horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: CHART.muted, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={88}
                tick={{ fill: CHART.ink, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tipStyle()} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={18}>
                {data.map((entry) => (
                  <Cell
                    key={entry.label || entry.name}
                    fill={
                      colorMap[entry.label] ||
                      colorMap[entry.name?.toLowerCase?.()] ||
                      CHART.teal
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}

export function ComboBarsCard({
  title,
  subtitle,
  series = [],
  bars = [],
  defaultRange = 14,
  stacked = false,
}) {
  const [range, setRange] = useState(defaultRange)
  const data = useMemo(() => sliceSeries(series, range), [series, range])

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      action={<RangeTabs value={range} onChange={setRange} />}
    >
      {!data.length ? (
        <Empty />
      ) : (
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: CHART.muted, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: CHART.muted, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={36}
              />
              <Tooltip
                contentStyle={tipStyle()}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullLabel || ''
                }
              />
              <Legend
                verticalAlign="top"
                height={28}
                iconType="circle"
                wrapperStyle={{ fontSize: 12 }}
              />
              {bars.map((b) => (
                <Bar
                  key={b.key}
                  dataKey={b.key}
                  name={b.name}
                  fill={b.color}
                  stackId={stacked ? 'a' : undefined}
                  radius={stacked ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                  maxBarSize={28}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}
