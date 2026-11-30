export const CHART = {
  ink: '#18181b',
  muted: '#71717a',
  grid: '#f4f4f5',
  border: '#e4e4e7',
  teal: '#0f766e',
  tealSoft: '#14b8a6',
  sky: '#0284c7',
  amber: '#d97706',
  emerald: '#059669',
  rose: '#e11d48',
  slate: '#64748b',
}

export const JOB_STATUS_COLORS = {
  open: CHART.sky,
  quoted: CHART.amber,
  booked: CHART.emerald,
  completed: CHART.slate,
  cancelled: CHART.rose,
}

export const BOOKING_STATUS_COLORS = {
  confirmed: CHART.amber,
  completed: CHART.emerald,
  cancelled: CHART.slate,
}

export const CARRIER_STATUS_COLORS = {
  pending: CHART.amber,
  active: CHART.emerald,
  rejected: CHART.rose,
}

export const QUOTE_STATUS_COLORS = {
  pending: CHART.sky,
  accepted: CHART.emerald,
  rejected: CHART.rose,
  withdrawn: CHART.slate,
  cancelled: CHART.slate,
  expired: '#a1a1aa',
}

export function money(n) {
  return `$${Number(n || 0).toLocaleString('en-NZ', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

export function niceLabel(s) {
  return String(s || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
