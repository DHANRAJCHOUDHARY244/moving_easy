'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getSocket, connectSocket } from '@/lib/socket-client'
import { useRealtime } from '@/components/realtime/RealtimeProvider'

/**
 * Join the job socket room and refresh when quotes/booking change.
 * Used by both customer and carrier job detail pages.
 */
export default function JobLiveRefresh({ jobId }) {
  const router = useRouter()
  const { scheduleRefresh, onNotification } = useRealtime()

  useEffect(() => {
    if (!jobId) return
    let cancelled = false
    let sock = null

    const onJobUpdated = (payload) => {
      if (cancelled) return
      if (payload?.jobId && String(payload.jobId) !== String(jobId)) return
      if (typeof scheduleRefresh === 'function') {
        scheduleRefresh(payload?.reason || 'job_updated')
      } else {
        router.refresh()
      }
    }

    const onRefresh = (payload) => {
      if (cancelled) return
      if (payload?.jobId && String(payload.jobId) !== String(jobId)) return
      if (typeof scheduleRefresh === 'function') {
        scheduleRefresh(payload?.reason || 'refresh')
      }
    }

    ;(async () => {
      sock = (await connectSocket()) || getSocket()
      if (cancelled || !sock) return
      sock.emit('job:subscribe', { jobId }, () => {})
      sock.on('job:updated', onJobUpdated)
      sock.on('refresh', onRefresh)
    })()

    const unsubNotify = onNotification?.((payload) => {
      if (cancelled) return
      const type = payload?.type
      const sameJob =
        !payload?.job_id || String(payload.job_id) === String(jobId)
      if (
        sameJob &&
        (type === 'quote_competition' ||
          type === 'new_quote' ||
          type === 'quote_accepted')
      ) {
        if (typeof scheduleRefresh === 'function') {
          scheduleRefresh(type)
        } else {
          router.refresh()
        }
      }
    })

    return () => {
      cancelled = true
      try {
        unsubNotify?.()
      } catch {
        /* ignore */
      }
      if (sock) {
        sock.emit('job:leave', { jobId })
        sock.off('job:updated', onJobUpdated)
        sock.off('refresh', onRefresh)
      }
    }
  }, [jobId, router, scheduleRefresh, onNotification])

  return null
}
