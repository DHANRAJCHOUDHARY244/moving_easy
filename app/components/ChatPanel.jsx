'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { Send } from 'lucide-react'
import { apiGet, apiPost, ApiError } from '@/lib/api/client'

function moderationToast(err) {
  const code = err?.data?.code
  const message = err?.message || err?.data?.error || ''
  if (code === 'CONTACT_SHARING_RESTRICTED') {
    return (
      message ||
      'Sharing personal contact information is restricted. Keep chat on MovingEasy.'
    )
  }
  if (code === 'ATTACHMENTS_NOT_ALLOWED') {
    return 'Documents and files cannot be sent until the quote is accepted.'
  }
  if (code === 'MODERATION_UNAVAILABLE') {
    return 'Please try again shortly.'
  }
  if (code === 'TOO_MANY_REQUESTS') {
    return 'Too many restricted messages. Please wait a few minutes, then try again.'
  }
  return message || 'Failed to send message'
}

export default function ChatPanel({
  conversationId,
  currentUserId,
  compact = false,
  /** Pre-accept / pre-booking: show policy banner and keep text-only */
  restrictOffPlatformContact = true,
}) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const listRef = useRef(null)
  const lastScrollKeyRef = useRef('')
  const didInitialScrollRef = useRef(false)

  const loadMessages = useCallback(async () => {
    try {
      const json = await apiGet(
        `/api/chat/messages?conversationId=${encodeURIComponent(conversationId)}`,
      )
      return json.messages ?? []
    } catch (e) {
      console.error('[ChatPanel] Fetch failed:', e.message)
      return null
    }
  }, [conversationId])

  const applyMessages = useCallback((data) => {
    if (!data) return
    setMessages((prev) => {
      if (
        prev.length === data.length &&
        prev[0]?.id === data[0]?.id &&
        prev[prev.length - 1]?.id === data[data.length - 1]?.id
      ) {
        return prev
      }
      return data
    })
  }, [])

  useEffect(() => {
    didInitialScrollRef.current = false
    lastScrollKeyRef.current = ''
    setMessages([])
    setLoading(true)
    let cancelled = false
    const fetchMessages = async () => {
      const data = await loadMessages()
      if (!cancelled) {
        applyMessages(data)
        setLoading(false)
      }
    }
    fetchMessages()
    return () => {
      cancelled = true
    }
  }, [loadMessages, applyMessages])

  useEffect(() => {
    const interval = setInterval(async () => {
      const data = await loadMessages()
      applyMessages(data)
    }, 4000)
    return () => clearInterval(interval)
  }, [loadMessages, applyMessages])

  // Scroll only inside the chat pane — never the whole page.
  // Skip if the user has scrolled up to read older messages.
  useEffect(() => {
    const el = listRef.current
    if (!el || messages.length === 0) return

    const key = `${messages.length}:${messages[messages.length - 1]?.id || ''}`
    const isNew = key !== lastScrollKeyRef.current
    lastScrollKeyRef.current = key
    if (!isNew) return

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const nearBottom = distanceFromBottom < 120
    const firstPaint = !didInitialScrollRef.current
    if (firstPaint || nearBottom) {
      el.scrollTop = el.scrollHeight
    }
    didInitialScrollRef.current = true
  }, [messages])

  const lastIncomingId = [...messages].reverse().find((m) => m.sender_id !== currentUserId)?.id
  useEffect(() => {
    if (loading) return
    apiPost('/api/chat/read', { conversationId }).catch(() => {})
  }, [conversationId, lastIncomingId, loading])

  const send = async () => {
    const body = text.trim()
    if (!body) return

    setSending(true)
    setText('')

    try {
      const json = await apiPost('/api/chat/messages', { conversationId, content: body })
      if (json.message) {
        setMessages((prev) => [...prev, json.message])
      }
      apiPost('/api/chat/notify', { conversationId }).catch(() => {})
    } catch (err) {
      toast.error(moderationToast(err instanceof ApiError ? err : null))
      setText(body)
    }

    setSending(false)
  }

  return (
    <div
      className={`flex flex-col bg-white ${
        compact
          ? 'h-[min(52dvh,420px)] min-h-[280px] rounded-xl'
          : 'h-[min(70dvh,520px)] min-h-[320px] rounded-xl border border-gray-200'
      }`}
    >
      {!compact && (
        <div className="border-b border-gray-100 px-4 py-3">
          <p className="text-sm font-semibold text-gray-800">Messages</p>
        </div>
      )}

      {restrictOffPlatformContact && (
        <div className="border-b border-amber-100 bg-amber-50 px-4 py-2.5">
          <p className="text-[11px] leading-snug text-amber-900">
            Text only until the quote is accepted — no phone, email, social
            accounts, or documents. Keep chat on MovingEasy.
          </p>
        </div>
      )}

      <div
        ref={listRef}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-3"
      >
        {loading ? (
          <p className="text-xs text-gray-400 text-center py-10">Loading...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-10">
            No messages yet. Say hello!
          </p>
        ) : (
          messages.map((m) => {
            const isMine = m.sender_id === currentUserId
            return (
              <div
                key={m.id}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    isMine
                      ? 'bg-teal-600 text-white rounded-br-md'
                      : 'bg-gray-100 text-gray-800 rounded-bl-md'
                  }`}
                >
                  <p className="leading-relaxed">{m.content}</p>
                  <p
                    className={`text-[10px] mt-1.5 ${
                      isMine ? 'text-teal-100' : 'text-gray-400'
                    }`}
                  >
                    {new Date(m.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="border-t border-gray-100 p-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          placeholder="Type a message..."
          disabled={sending}
          className="flex-1 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:opacity-50"
        />
        <button
          onClick={send}
          disabled={sending || !text.trim()}
          className="bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white rounded-lg px-3.5 py-2.5 transition-colors"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
