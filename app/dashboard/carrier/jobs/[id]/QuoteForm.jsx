'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  PLATFORM_FEE_RATE,
  MIN_WALLET_TO_QUOTE,
  formatMoney,
  platformFee,
  walletCoverageError,
} from '@/lib/quotes'
import { apiPost, ApiError } from '@/lib/api/client'

export default function QuoteForm({
  jobId,
  existingQuote,
  walletBalance,
  compact = false,
  feeRate = PLATFORM_FEE_RATE,
  minWallet = MIN_WALLET_TO_QUOTE,
}) {
  const [price, setPrice] = useState(existingQuote?.price || '')
  const [message, setMessage] = useState(existingQuote?.message || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [errorReason, setErrorReason] = useState('')

  const router = useRouter()

  const numericPrice = Number(price)
  const fee = useMemo(
    () => (numericPrice > 0 ? platformFee(numericPrice, feeRate) : 0),
    [numericPrice, feeRate],
  )
  const coverage = useMemo(() => {
    if (!price || !(numericPrice > 0)) {
      if (Number(walletBalance) < Number(minWallet)) {
        return walletCoverageError(walletBalance, minWallet || 1, feeRate, minWallet)
      }
      return null
    }
    return walletCoverageError(walletBalance, numericPrice, feeRate, minWallet)
  }, [price, numericPrice, walletBalance, feeRate, minWallet])

  const afterAccept =
    fee > 0 ? Math.round((Number(walletBalance || 0) - fee) * 100) / 100 : null
  const blocked = Boolean(coverage)

  if (existingQuote) {
    return (
      <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
        <p className="mb-1 font-semibold text-teal-800">Quote submitted</p>
        <p className="text-sm text-teal-700">
          Your price: <strong>{formatMoney(existingQuote.price)}</strong>
        </p>
        {existingQuote.message && (
          <p className="mt-2 text-sm text-teal-600">{existingQuote.message}</p>
        )}
        <p className="mt-2 text-xs capitalize text-teal-500">
          Status: {existingQuote.status}
        </p>
      </div>
    )
  }

  const submit = async () => {
    if (!price) {
      setError('Please enter a price')
      setErrorReason('')
      return
    }
    if (coverage) {
      setError(coverage.error)
      setErrorReason(coverage.reason)
      return
    }

    setLoading(true)
    setError('')
    setErrorReason('')

    try {
      let data
      try {
        data = await apiPost('/api/quotes/create', {
          jobId,
          price: Number(price),
          message,
        })
      } catch (e) {
        const errData = e instanceof ApiError ? e.data : {}
        if (errData.insufficientBalance) {
          setError(errData.error || 'Insufficient wallet balance')
          setErrorReason(errData.reason || '')
          toast.error(errData.reason || errData.error || 'Insufficient wallet balance', {
            duration: 7000,
          })
        } else {
          setError(errData?.error || e.message || 'Could not submit quote')
          setErrorReason(errData?.reason || '')
        }
        setLoading(false)
        return
      }

      if (data.insufficientBalance) {
        setError(data.error || 'Insufficient wallet balance')
        setErrorReason(data.reason || '')
        toast.error(data.reason || data.error || 'Insufficient wallet balance', {
          duration: 7000,
        })
        setLoading(false)
        return
      }

      if (data.error) {
        setError(data.error)
        setErrorReason(data.reason || '')
        setLoading(false)
        return
      }

      toast.success('Quote submitted')
      router.refresh()
    } catch {
      setError('Something went wrong')
      setErrorReason('')
      setLoading(false)
    }
  }

  return (
    <div
      className={
        compact ? '' : 'rounded-xl border border-gray-200 bg-white p-6'
      }
    >
      {!compact && (
        <h2 className="mb-5 text-lg font-bold">Submit your quote</h2>
      )}

      <div className="space-y-3.5">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
            Your price (NZD)
            <span className="text-red-400"> *</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-zinc-400">
              $
            </span>
            <input
              type="number"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value)
                setError('')
                setErrorReason('')
              }}
              placeholder="350"
              min="1"
              step="1"
              inputMode="decimal"
              className="w-full rounded-xl border border-zinc-200 bg-white py-3 pl-7 pr-3 text-lg font-semibold tabular-nums text-zinc-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
            Note to customer
            <span className="font-normal normal-case tracking-normal text-zinc-400">
              {' '}
              (optional)
            </span>
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Why should they pick you?"
            className="w-full resize-none rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
      </div>

      {price && numericPrice > 0 && (
        <div className="mt-4 space-y-2 rounded-xl bg-zinc-50 p-3 text-sm">
          <div className="flex justify-between text-zinc-600">
            <span>Wallet balance</span>
            <span className="font-medium tabular-nums">
              {formatMoney(walletBalance)}
            </span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>
              Platform fee ({Math.round(Number(feeRate) * 10000) / 100}%)
            </span>
            <span className="font-medium tabular-nums text-rose-600">
              −{formatMoney(fee)}
            </span>
          </div>
          <div className="flex justify-between border-t border-zinc-200 pt-2 font-semibold text-zinc-800">
            <span>After accept</span>
            <span
              className={`tabular-nums ${
                afterAccept != null && afterAccept < 0
                  ? 'text-rose-600'
                  : 'text-zinc-900'
              }`}
            >
              {afterAccept != null ? formatMoney(afterAccept) : '—'}
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Fee is only taken from your wallet if the customer accepts.
          </p>
        </div>
      )}

      {coverage && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
          <p className="font-semibold">{coverage.error}</p>
          <p className="mt-1 text-xs leading-relaxed text-red-600/90">
            {coverage.reason}
          </p>
          {coverage.shortfall != null && (
            <p className="mt-2 text-xs font-medium">
              Add {formatMoney(coverage.shortfall)} to continue.
            </p>
          )}
        </div>
      )}

      {(error || errorReason) && !coverage && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
          {error && <p className="font-semibold">{error}</p>}
          {errorReason && (
            <p className="mt-1 text-xs leading-relaxed text-red-600/90">
              {errorReason}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={
          blocked ? () => router.push('/dashboard/carrier/wallet') : submit
        }
        disabled={loading}
        className={`mt-4 w-full rounded-xl py-3.5 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
          blocked
            ? 'bg-red-600 hover:bg-red-700'
            : 'bg-teal-600 hover:bg-teal-700'
        }`}
      >
        {loading
          ? 'Submitting...'
          : blocked
            ? 'Top up wallet'
            : 'Submit quote'}
      </button>
    </div>
  )
}
