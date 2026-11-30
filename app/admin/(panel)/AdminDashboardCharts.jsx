'use client'

import {
  TrendAreaCard,
  DualTrendCard,
  StatusDonutCard,
  StatusBarsCard,
  ComboBarsCard,
} from '@/components/analytics/InteractiveCharts'
import { StatPill } from '@/components/analytics/ChartCard'
import {
  CHART,
  JOB_STATUS_COLORS,
  BOOKING_STATUS_COLORS,
  CARRIER_STATUS_COLORS,
  money,
} from '@/components/analytics/chart-theme'

export default function AdminDashboardCharts({
  jobsByStatus = [],
  bookingsByStatus = [],
  carriersByStatus = [],
  jobsTrend = [],
  quotesTrend = [],
  feesTrend = [],
  activityTrend = [],
  summary = {},
}) {
  return (
    <div className="mb-8 space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatPill label="Jobs (30d)" value={summary.jobs30 ?? 0} tone="teal" />
        <StatPill label="Quotes (30d)" value={summary.quotes30 ?? 0} />
        <StatPill
          label="Fees (30d)"
          value={money(summary.fees30 ?? 0)}
          tone="green"
        />
        <StatPill
          label="Win rate"
          value={`${summary.winRate ?? 0}%`}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DualTrendCard
          title="Marketplace pulse"
          subtitle="Jobs posted vs quotes received — hover any day for detail"
          series={activityTrend}
          lines={[
            { key: 'jobs', name: 'Jobs', color: CHART.sky },
            { key: 'quotes', name: 'Quotes', color: CHART.teal },
          ]}
          defaultRange={14}
        />

        <TrendAreaCard
          title="Platform fee revenue"
          subtitle="Fee deductions collected when quotes are accepted"
          series={feesTrend}
          dataKey="amount"
          color={CHART.emerald}
          formatValue="money"
          defaultRange={14}
        />

        <StatusDonutCard
          title="Jobs by status"
          subtitle="Live mix across the marketplace"
          rows={jobsByStatus}
          colorMap={JOB_STATUS_COLORS}
        />

        <StatusDonutCard
          title="Carrier pipeline"
          subtitle="Pending · active · rejected applications"
          rows={carriersByStatus}
          colorMap={CARRIER_STATUS_COLORS}
        />

        <TrendAreaCard
          title="New jobs over time"
          subtitle="Daily move requests created"
          series={jobsTrend}
          dataKey="n"
          color={CHART.sky}
          defaultRange={14}
        />

        <TrendAreaCard
          title="Quotes over time"
          subtitle="Carrier bidding volume"
          series={quotesTrend}
          dataKey="n"
          color={CHART.teal}
          defaultRange={14}
        />

        <StatusBarsCard
          title="Bookings by status"
          subtitle="Confirmed, completed, and cancelled"
          rows={bookingsByStatus}
          colorMap={BOOKING_STATUS_COLORS}
        />

        <ComboBarsCard
          title="Jobs vs quotes (stacked view)"
          subtitle="Compare posting volume against bidding activity"
          series={activityTrend}
          bars={[
            { key: 'jobs', name: 'Jobs', color: CHART.sky },
            { key: 'quotes', name: 'Quotes', color: CHART.tealSoft },
          ]}
          defaultRange={14}
        />
      </div>
    </div>
  )
}
