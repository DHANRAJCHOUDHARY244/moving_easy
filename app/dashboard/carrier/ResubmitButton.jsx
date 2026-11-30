'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function ResubmitButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function resubmit() {
    setLoading(true)
    try {
      const res = await fetch('/api/carriers/resubmit', {
        method: 'POST',
        credentials: 'include',
      })
      const data = await res.json()
      if (!res.ok) toast.error(data.error || 'Could not resubmit')
      else {
        toast.success('Resubmitted for approval')
        router.refresh()
      }
    } catch {
      toast.error('Network error')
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
