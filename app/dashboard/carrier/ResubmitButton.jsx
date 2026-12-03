'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { apiPost, ApiError } from '@/lib/api/client'

export default function ResubmitButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function resubmit() {
    setLoading(true)
    try {
      await apiPost('/api/carriers/resubmit', {})
      toast.success('Resubmitted for approval')
      router.refresh()
    } catch (e) {
      toast.error(e instanceof ApiError ? e.data?.error || e.message : 'Network error')
    }
    setLoading(false)
  }

  return (
    <button
      onClick={resubmit}
      disabled={loading}
      className="mt-3 text-sm font-semibold bg-teal-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
    >
      {loading ? 'Submitting…' : 'Resubmit for approval'}
    </button>
  )
}
