'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { toast } from 'sonner'
import { apiPost } from '@/lib/api/client'

export default function SupportCsatPrompt({
  threadId,
  visible,
  onDone,
}) {
  const [score, setScore] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)

  if (!visible || !threadId) return null

  const submit = async () => {
    if (score < 1) {
      toast.error('Pick a star rating')
      return
    }
    setSending(true)
    try {
      await apiPost('/api/support/csat', {
        threadId,
        score,
        comment: comment.trim() || undefined,
      })
      toast.success('Thanks for your feedback')
      onDone?.(score)
    } catch (e) {
      toast.error(e?.message || 'Could not submit rating')
    }
    setSending(false)
  }

  return (
    <div className="mx-3 mb-3 rounded-xl border border-amber-100 bg-amber-50/70 p-3">
      <p className="text-sm font-semibold text-slate-800">
        How was this support conversation?
      </p>
      <p className="mt-0.5 text-[11px] text-slate-500">
        Your rating helps us improve response quality.
      </p>
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setScore(n)}
            className="rounded-lg p-1 transition hover:bg-white"
            aria-label={`${n} stars`}
          >
            <Star
              size={22}
              className={
                (hover || score) >= n
                  ? 'fill-amber-400 text-amber-500'
                  : 'text-slate-300'
              }
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment"
        rows={2}
        className="mt-2 w-full rounded-lg border border-amber-100 bg-white px-2.5 py-2 text-xs outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-100"
      />
      <button
        type="button"
        disabled={sending || score < 1}
        onClick={submit}
        className="mt-2 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-40"
      >
        {sending ? 'Sending…' : 'Submit rating'}
      </button>
    </div>
  )
}
