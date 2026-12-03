'use client'
import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { apiPost, ApiError } from '@/lib/api/client'

export default function WalletTopup() {
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      toast.success('Wallet topped up successfully!')
      router.replace('/dashboard/carrier/wallet')
    } else if (searchParams.get('cancelled') === 'true') {
      toast('Payment cancelled.')
      router.replace('/dashboard/carrier/wallet')
    }
  }, [searchParams, router])

  const handleTopup = async () => {
    const num = parseInt(amount, 10)
    if (!num || num < 1 || num > 10000) {
      toast.error('Enter an amount between $1 and $10,000')
      return
    }
    setLoading(true)
    try {
      const data = await apiPost('/api/wallet/topup', { amount: num })
      if (data.error) {
        toast.error(data.error)
        setLoading(false)
      } else if (data.url) {
        window.location.href = data.url
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.data?.error || e.message : 'Top-up failed')
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
          $
        </span>
        <input
          type="number"
          min={1}
          max={10000}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Enter amount"
          className="w-full min-h-12 border border-gray-200 rounded-xl py-3 pl-8 pr-4 text-sm font-bold text-gray-700 placeholder:text-gray-300 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
        />
      </div>
      <button
        onClick={handleTopup}
        disabled={loading || !amount}
        className="shrink-0 min-h-12 w-full sm:w-auto bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-xl px-6 py-3 text-sm font-bold transition-all disabled:cursor-not-allowed"
      >
        {loading ? 'Redirecting…' : 'Top up'}
      </button>
    </div>
  )
}
