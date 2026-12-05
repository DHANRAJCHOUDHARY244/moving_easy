'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiGet, ApiError } from '@/lib/api/client'

export default function MessagesOpenClient({
  conversationId,
  jobsHref = '/dashboard/jobs',
}) {
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await apiGet(
          `/api/chat/open?conversationId=${encodeURIComponent(conversationId)}`,
        )
        if (cancelled) return
        if (data?.link) {
          window.location.replace(data.link)
          return
        }
        setError('Chat not found')
      } catch (err) {
        if (cancelled) return
        const status = err instanceof ApiError ? err.status : null
        if (status === 404) {
          setError('This conversation link is invalid or the chat no longer exists.')
        } else if (status === 403) {
          setError('You no longer have access to this chat.')
        } else {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Could not open this chat. Please try again from Jobs.',
          )
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [conversationId])

  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      {error ? (
        <>
          <h1 className="text-xl font-semibold text-slate-900">Chat not found</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <Link
            href={jobsHref}
            className="mt-6 inline-block text-sm font-medium text-teal-700 hover:underline"
          >
            Back to jobs
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-xl font-semibold text-slate-900">Opening chat…</h1>
          <p className="mt-2 text-sm text-slate-600">Taking you to the job conversation.</p>
        </>
      )}
    </div>
  )
}
