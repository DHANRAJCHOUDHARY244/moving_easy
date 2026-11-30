import mongoose from 'mongoose'
import { connectMongo } from '@/lib/mongo'
import { Quote } from '@/models/Quote'
import { Booking } from '@/models/Booking'
import { WalletTransaction } from '@/models/WalletTransaction'
import {
  dayKeys,
  fillSeries,
  sinceDaysAgo,
  statusRows,
} from '@/lib/analytics-series'
import { getCompanySettings } from '@/lib/company-settings'
import { platformFee } from '@/lib/quotes'

function asObjectId(id) {
  if (id instanceof mongoose.Types.ObjectId) return id
  if (mongoose.Types.ObjectId.isValid(id) && String(id).length === 24) {
    return new mongoose.Types.ObjectId(id)
  }
  return null
}

/** Build chart-ready analytics for a carrier dashboard. */
export async function loadCarrierAnalytics(carrierId) {
  const oid = asObjectId(carrierId)
  if (!oid) {
    return {
      quotesByStatus: [],
      bookingsByStatus: [],
      quotesTrend: [],
      earningsTrend: [],
      walletTrend: [],
      summary: {},
    }
  }

  await connectMongo()
  const company = await getCompanySettings()
  const feeRate = company.platform_fee_rate
  const since = sinceDaysAgo(30)
  const keys = dayKeys(30)

  const [
    quotesByStatusAgg,
    bookingsByStatusAgg,
    quotesTrendAgg,
    winsTrendAgg,
    acceptedQuotes,
    walletAgg,
    { totalQuotes, acceptedCount, completedCount },
  ] = await Promise.all([
    Quote.aggregate([
      { $match: { carrier_id: oid } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { carrier_id: oid } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]),
    Quote.aggregate([
      { $match: { carrier_id: oid, created_at: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
          n: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      {
        $match: {
          carrier_id: oid,
          status: { $in: ['confirmed', 'completed'] },
          created_at: { $gte: since },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
          n: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Quote.find({
      carrier_id: oid,
      status: 'accepted',
      created_at: { $gte: since },
    })
      .select('price created_at')
      .lean(),
    WalletTransaction.aggregate([
      { $match: { carrier_id: oid, created_at: { $gte: since } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
            type: '$type',
          },
          amount: { $sum: '$amount' },
        },
      },
    ]),
    Promise.all([
      Quote.countDocuments({ carrier_id: oid }),
      Quote.countDocuments({ carrier_id: oid, status: 'accepted' }),
      Booking.countDocuments({ carrier_id: oid, status: 'completed' }),
    ]).then(([totalQuotes, acceptedCount, completedCount]) => ({
      totalQuotes,
      acceptedCount,
      completedCount,
    })),
  ])

  const quotesFilled = fillSeries(keys, quotesTrendAgg)
  const winsFilled = fillSeries(keys, winsTrendAgg)
  const quotesByDay = Object.fromEntries(
    quotesFilled.map((r) => [r.date, r.n || 0]),
  )
  const winsByDay = Object.fromEntries(winsFilled.map((r) => [r.date, r.n || 0]))

  const quotesTrend = keys.map((k) => ({
    date: k,
    label: k.slice(5),
    fullLabel: new Date(`${k}T12:00:00`).toLocaleDateString('en-NZ', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }),
    quotes: quotesByDay[k] || 0,
    wins: winsByDay[k] || 0,
    n: quotesByDay[k] || 0,
  }))

  const earningsByDay = {}
  for (const q of acceptedQuotes || []) {
    const day = new Date(q.created_at).toISOString().slice(0, 10)
    const net = Number(q.price) - platformFee(q.price, feeRate)
    earningsByDay[day] = (earningsByDay[day] || 0) + net
  }
  const earningsTrend = keys.map((k) => ({
    date: k,
    label: k.slice(5),
    fullLabel: new Date(`${k}T12:00:00`).toLocaleDateString('en-NZ', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }),
    amount: Number((earningsByDay[k] || 0).toFixed(2)),
  }))

  const walletMap = {}
  for (const row of walletAgg || []) {
    const day = row._id?.day
    if (!day) continue
    if (!walletMap[day]) walletMap[day] = { topup: 0, fees: 0 }
    if (row._id.type === 'topup') walletMap[day].topup += Number(row.amount) || 0
    if (row._id.type === 'fee_deduction')
      walletMap[day].fees += Number(row.amount) || 0
  }
  const walletTrend = keys.map((k) => ({
    date: k,
    label: k.slice(5),
    fullLabel: new Date(`${k}T12:00:00`).toLocaleDateString('en-NZ', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }),
    topup: Number((walletMap[k]?.topup || 0).toFixed(2)),
    fees: Number((walletMap[k]?.fees || 0).toFixed(2)),
  }))

  const activeQuotes =
    quotesByStatusAgg.find((r) => r._id === 'pending')?.n || 0
  const winRate =
    totalQuotes > 0 ? Math.round((acceptedCount / totalQuotes) * 100) : 0
  const earnings30 = earningsTrend.reduce((s, r) => s + (r.amount || 0), 0)

  return {
    quotesByStatus: statusRows(quotesByStatusAgg, [
      'pending',
      'accepted',
      'rejected',
      'withdrawn',
      'cancelled',
    ]),
    bookingsByStatus: statusRows(bookingsByStatusAgg, [
      'confirmed',
      'completed',
      'cancelled',
    ]),
    quotesTrend,
    earningsTrend,
    walletTrend,
    summary: {
      activeQuotes,
      winRate,
      earnings30: Number(earnings30.toFixed(2)),
      completed: completedCount,
    },
  }
}
