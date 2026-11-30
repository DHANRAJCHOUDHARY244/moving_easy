'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function CompanySettingsForm({ initial }) {
  const router = useRouter()
  const [feePercent, setFeePercent] = useState(
    String(Math.round(Number(initial.platform_fee_rate || 0) * 10000) / 100),
  )
  const [minWallet, setMinWallet] = useState(
    String(Number(initial.min_wallet_to_quote ?? 1)),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    const pct = Number(feePercent)
    const min = Number(minWallet)
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      setError('Fee percent must be between 0 and 100')
      setSaving(false)
      return
    }
    if (!Number.isFinite(min) || min < 0) {
      setError('Minimum wallet must be 0 or more')
      setSaving(false)
      return
    }

    try {
      const res = await fetch('/api/admin/company-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          platform_fee_rate: pct / 100,
          min_wallet_to_quote: min,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Could not save settings')
        setSaving(false)
        return
      }
      toast.success('Company settings saved')
      if (data.settings) {
        setFeePercent(
          String(
            Math.round(Number(data.settings.platform_fee_rate) * 10000) / 100,
          ),
        )
        setMinWallet(String(data.settings.min_wallet_to_quote))
      }
      router.refresh()
    } catch {
      setError('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Platform fee rate
        </label>
        <div className="relative max-w-xs">
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={feePercent}
            onChange={(e) => setFeePercent(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-3 pr-10 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
            %
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          Deducted from the carrier wallet when a quote is accepted (e.g. 18 =
          18%).
        </p>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          Minimum wallet to quote
        </label>
        <div className="relative max-w-xs">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
            $
          </span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={minWallet}
            onChange={(e) => setMinWallet(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-7 pr-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          Carriers need at least this balance to submit any quote. They must
          also cover the platform fee for that quote price.
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  )
}
