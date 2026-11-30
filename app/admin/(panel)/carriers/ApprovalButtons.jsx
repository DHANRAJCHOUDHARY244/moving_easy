'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { XCircle, RotateCcw, Ban, Clock, Loader2 } from 'lucide-react'

export default function ApprovalButtons({ carrierId, currentStatus }) {
  const [loading, setLoading] = useState(null)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState('')
  const router = useRouter()

  const updateStatus = async (status, rejectionReason) => {
    setLoading(status)
    try {
      const res = await fetch('/api/admin/carriers/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrierId,
          status,
          reason: rejectionReason || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to update')
        setLoading(null)
        return
      }
      if (status === 'rejected') toast.success('Carrier rejected')
      else if (status === 'active') toast.success('Carrier approved')
      else if (status === 'pending') toast.success('Carrier set to pending')
      setRejectOpen(false)
      setReason('')
      router.refresh()
    } catch {
      toast.error('Network error')
      setLoading(null)
    }
  }

  const grantAccess = async () => {
    setLoading('grant')
    try {
      const res = await fetch('/api/admin/carriers/grant-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ carrierId }),
      })
      const data = await res.json()
      if (!res.ok) {
        const missing = Array.isArray(data.missing) ? data.missing.join('; ') : ''
        toast.error(
          data.error ||
            (missing
              ? `Profile incomplete: ${missing}`
              : 'Failed to grant access'),
        )
        setLoading(null)
        return
      }
      toast.success('Access granted — email sent to carrier')
      router.refresh()
    } catch {
      toast.error('Network error')
      setLoading(null)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {currentStatus === 'pending' && (
          <>
            <button
              onClick={grantAccess}
              disabled={loading !== null}
              className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              {loading === 'grant' ? (
                <Loader2 size={12} className="animate-spin" />
              ) : null}
              Approve &amp; Email
            </button>
            <button
              onClick={() => setRejectOpen(true)}
              disabled={loading !== null}
              className="flex items-center gap-1 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              <XCircle size={12} />
              Reject
            </button>
          </>
        )}

        {currentStatus === 'rejected' && (
          <>
            <button
              onClick={grantAccess}
              disabled={loading !== null}
              className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              {loading === 'grant' ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <RotateCcw size={12} />
              )}
              Approve &amp; Email
            </button>
            <button
              onClick={() => updateStatus('pending')}
              disabled={loading !== null}
              className="flex items-center gap-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              <Clock size={12} />
              Set Pending
            </button>
          </>
        )}

        {currentStatus === 'active' && (
          <>
            <button
              onClick={() => setRejectOpen(true)}
              disabled={loading !== null}
              className="flex items-center gap-1 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              <Ban size={12} />
              Suspend
            </button>
            <button
              onClick={() => updateStatus('pending')}
              disabled={loading !== null}
              className="flex items-center gap-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              <Clock size={12} />
              Set Pending
            </button>
          </>
        )}
      </div>

      {rejectOpen && (
        <div className="border border-red-100 bg-red-50 rounded-xl p-3 space-y-2">
          <label className="block text-xs font-semibold text-red-800">
            Rejection reason (required)
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full text-sm border border-red-200 rounded-lg px-3 py-2"
            placeholder="Explain what the carrier must fix…"
          />
          <div className="flex gap-2">
            <button
              onClick={() => updateStatus('rejected', reason)}
              disabled={loading !== null || !reason.trim()}
              className="bg-red-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
            >
              {loading === 'rejected' ? 'Saving…' : 'Confirm reject'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRejectOpen(false)
                setReason('')
              }}
              className="text-xs text-gray-600 px-3 py-1.5"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
