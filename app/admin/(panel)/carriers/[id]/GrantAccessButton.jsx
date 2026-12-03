'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CheckCircle, Loader2 } from 'lucide-react'
import { apiPost, ApiError } from '@/lib/api/client'

export default function GrantAccessButton({ carrierId }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleGrant = async () => {
    setLoading(true)
    try {
      await apiPost('/api/admin/carriers/grant-access', { carrierId })

      toast.success('Access granted — email sent to carrier')
      router.refresh()
    } catch (e) {
      toast.error(e instanceof ApiError ? e.data?.error || e.message : 'Network error')
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleGrant}
      disabled={loading}
      className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50 transition-colors"
    >
      {loading ? (
        <Loader2 size={12} className="animate-spin" />
      ) : (
        <CheckCircle size={12} />
      )}
      Grant Access
    </button>
  )
}
