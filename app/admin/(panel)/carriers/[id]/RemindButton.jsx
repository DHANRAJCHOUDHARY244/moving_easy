'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Mail } from 'lucide-react'
import { apiPost, ApiError } from '@/lib/api/client'

export default function RemindButton({ carrierId }) {
  const [busy, setBusy] = useState(false)

  async function send() {
    setBusy(true)
    try {
      const data = await apiPost('/api/admin/carriers/remind', { carrierId })
      toast.success(`Reminder sent to ${data.sentTo}`)
    } catch (e) {
      toast.error(e instanceof ApiError ? e.data?.error || e.message : 'Could not send the reminder')
    }
    setBusy(false)
  }

  return (
    <button
      onClick={send}
      disabled={busy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
    >
      <Mail size={13} />
      {busy ? 'Sending…' : 'Email reminder'}
    </button>
  )
}
