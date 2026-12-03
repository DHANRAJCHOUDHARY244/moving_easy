'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Check, X, Loader2 } from 'lucide-react'
import { apiPost, ApiError } from '@/lib/api/client'

export default function RefundRequestActions({ requestId }) {
  const [loading, setLoading] = useState(null)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState('')
  const router = useRouter()

  async function approve() {
    setLoading('approve')
    try {
      await apiPost(`/api/admin/refund-requests/${requestId}`, {
        action: 'approve',
      })
      toast.success('Fee refund approved — carrier wallet credited')
      router.refresh()
    } catch (e) {
      toast.error(
        e instanceof ApiError
          ? e.data?.error?.message || e.data?.error || e.message
          : 'Network error',
      )
    } finally {
      setLoading(null)
    }
  }

  async function reject() {
    if (!reason.trim()) {
      toast.error('Please give a reason for rejecting')
      return
    }
    setLoading('reject')
    try {
      await apiPost(`/api/admin/refund-requests/${requestId}`, {
        action: 'reject',
        reason: reason.trim(),
      })
      toast.success('Fee refund rejected')
      setRejectOpen(false)
      router.refresh()
    } catch (e) {
      toast.error(
        e instanceof ApiError
          ? e.data?.error?.message || e.data?.error || e.message
          : 'Network error',
      )
    } finally {
      setLoading(null)
    }
  }

  if (rejectOpen) {
    return (
      <div className="flex w-full max-w-sm flex-col gap-2">
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          placeholder="Reason for rejecting…"
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-400"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={reject}
            disabled={loading !== null}
            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {loading === 'reject' ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <X size={12} />
            )}
            Confirm reject
          </button>
          <button
            type="button"
            onClick={() => setRejectOpen(false)}
            disabled={loading !== null}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-shrink-0 gap-2">
      <button
        type="button"
        onClick={approve}
        disabled={loading !== null}
        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {loading === 'approve' ? (
          <Loader2 size={12} className="animate-spin" />
        ) : (
          <Check size={12} />
        )}
        Approve
      </button>
      <button
        type="button"
        onClick={() => setRejectOpen(true)}
        disabled={loading !== null}
        className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
      >
        <X size={12} />
        Reject
      </button>
    </div>
  )
}
