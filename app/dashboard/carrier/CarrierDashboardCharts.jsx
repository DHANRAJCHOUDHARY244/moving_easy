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
  BOOKING_STATUS_COLORS,
  QUOTE_STATUS_COLORS,
  money,
} from '@/components/analytics/chart-theme'

export default function CarrierDashboardCharts({
  quotesByStatus = [],
  bookingsByStatus = [],
  quotesTrend = [],
  earningsTrend = [],
  walletTrend = [],
  summary = {},
}) {
  return (
    <div className="mb-6 space-y-4">
      <div>
        <h2 className="text-base font-bold text-zinc-900">Your performance</h2>
        <p className="mt-0.5 text-sm text-zinc-500">
          Interactive insights — switch ranges and hover for day detail.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatPill label="Active quotes" value={summary.activeQuotes ?? 0} tone="teal" />
        <StatPill label="Win rate" value={`${summary.winRate ?? 0}%`} tone="amber" />
        <StatPill
          label="Earnings (30d)"
          value={money(summary.earnings30 ?? 0)}
          tone="green"
        />
        <StatPill label="Completed" value={summary.completed ?? 0} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DualTrendCard
          title="Bidding activity"
          subtitle="Quotes you submitted vs bookings won"
          series={quotesTrend}
          lines={[
            { key: 'quotes', name: 'Quotes', color: CHART.teal },
            { key: 'wins', name: 'Wins', color: CHART.emerald },
          ]}
          defaultRange={14}
        />

        <TrendAreaCard
          title="Estimated earnings"
          subtitle="Accepted quote value after platform fee (approx.)"
          series={earningsTrend}
          dataKey="amount"
          color={CHART.emerald}
          formatValue="money"
          defaultRange={14}
        />

        <StatusDonutCard
          title="Quotes by status"
          subtitle="Where your bids stand right now"
          rows={quotesByStatus}
          colorMap={QUOTE_STATUS_COLORS}
        />

        <StatusBarsCard
          title="Bookings by status"
          subtitle="Jobs you were hired for"
          rows={bookingsByStatus}
          colorMap={BOOKING_STATUS_COLORS}
        />

        <ComboBarsCard
          title="Wallet movement"
          subtitle="Top-ups vs platform fees deducted"
          series={walletTrend}
          bars={[
            { key: 'topup', name: 'Top-ups', color: CHART.emerald },
            { key: 'fees', name: 'Fees', color: CHART.rose },
          ]}
          defaultRange={14}
        />

        <TrendAreaCard
          title="Quotes submitted"
          subtitle="How often you are bidding"
          series={quotesTrend.map((r) => ({
            ...r,
            n: r.quotes ?? r.n ?? 0,
          }))}
          dataKey="n"
          color={CHART.teal}
          defaultRange={14}
        />
      </div>
    </div>
  )
}
