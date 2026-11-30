/** Shared date-series helpers for admin/carrier dashboards. */

export function dayKeys(days) {
  const keys = []
  const now = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    keys.push(d.toISOString().slice(0, 10))
  }
  return keys
}

export function fillSeries(keys, rows, { valueKey = 'n', mapValue } = {}) {
  const byDay = Object.fromEntries(
    (rows || []).map((r) => [r._id, mapValue ? mapValue(r) : Number(r.n) || 0]),
  )
  return keys.map((k) => {
    const value = byDay[k] || 0
    return {
      date: k,
      label: k.slice(5),
      fullLabel: new Date(`${k}T12:00:00`).toLocaleDateString('en-NZ', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
      n: valueKey === 'n' ? value : undefined,
      amount: valueKey === 'amount' ? value : undefined,
      [valueKey]: value,
    }
  })
}

export function statusRows(agg, order) {
  const map = Object.fromEntries(
    (agg || []).map((r) => [r._id || 'unknown', Number(r.n) || 0]),
  )
  return order.map((label) => ({
    label,
    name: String(label).replace(/_/g, ' '),
    n: map[label] || 0,
    value: map[label] || 0,
  }))
}

export function sinceDaysAgo(days) {
  const since = new Date()
  since.setHours(0, 0, 0, 0)
  since.setDate(since.getDate() - (days - 1))
  return since
}
