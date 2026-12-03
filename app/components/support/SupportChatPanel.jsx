'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Send,
  Headphones,
  Paperclip,
  FileText,
  Check,
  CheckCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiGet, apiPost, apiUpload } from '@/lib/api/client'
import { getSocket } from '@/lib/socket-client'
import { useRealtime } from '@/components/realtime/RealtimeProvider'
import LiveAdminsStrip from './LiveAdminsStrip'
import SupportCsatPrompt from './SupportCsatPrompt'

function isImageMime(mime) {
  return String(mime || '').startsWith('image/')
}

export default function SupportChatPanel({
  currentUserId,
  mode = 'user',
  threadId: threadIdProp = null,
  title = 'Customer support',
  showLiveStrip = true,
  cannedReplies = null,
}) {
  const { connected } = useRealtime()
  const [threadId, setThreadId] = useState(threadIdProp)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [peerTyping, setPeerTyping] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [threadMeta, setThreadMeta] = useState(null)
  const listRef = useRef(null)
  const fileRef = useRef(null)
  const lastScrollKeyRef = useRef('')
  const didInitialScrollRef = useRef(false)
  const lastTypingEmitRef = useRef(0)
  const peerTypingClearRef = useRef(null)

  const isAdmin = mode === 'admin'
  const uploadPath = isAdmin ? '/api/admin/support/upload' : '/api/support/upload'

  const load = useCallback(async () => {
    try {
      if (isAdmin) {
        if (!threadId) return null
        return await apiGet(`/api/admin/support/${threadId}`)
      }
      let tid = threadId
      if (!tid) {
        const created = await apiGet('/api/support/thread')
        tid = created.thread?.id
        if (tid) setThreadId(tid)
      }
      if (!tid) return null
      return await apiGet(
        `/api/support/messages?threadId=${encodeURIComponent(tid)}`,
      )
    } catch (e) {
      console.error('[SupportChat]', e.message)
      return null
    }
  }, [isAdmin, threadId])

  useEffect(() => {
    if (threadIdProp) setThreadId(threadIdProp)
  }, [threadIdProp])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    load().then((data) => {
      if (cancelled || !data) {
        if (!cancelled) setLoading(false)
        return
      }
      setMessages(data.messages || [])
      if (data.thread?.id) setThreadId(data.thread.id)
      if (data.thread) setThreadMeta(data.thread)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [load])

  // Join socket room; live messages; reconnect hydrate
  useEffect(() => {
    const sock = getSocket()
    if (!sock || !threadId) return

    const join = () => sock.emit('support:join', { threadId })
    join()

    const onMsg = (payload) => {
      if (String(payload?.threadId) !== String(threadId)) return
      const msg = payload.message
      if (!msg?.id) return
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev
        return [...prev, msg]
      })
    }

    const onRead = (payload) => {
      if (String(payload?.threadId) !== String(threadId)) return
      const kind = payload.senderKind
      // Peer read our messages
      setMessages((prev) =>
        prev.map((m) => {
          if (m.read_at) return m
          if (kind === 'user' && m.sender_kind === 'admin') {
            return { ...m, read_at: payload.at }
          }
          if (kind === 'admin' && m.sender_kind === 'user') {
            return { ...m, read_at: payload.at }
          }
          return m
        }),
      )
    }

    const onTyping = (payload) => {
      if (String(payload?.threadId) !== String(threadId)) return
      if (String(payload.userId) === String(currentUserId)) return
      setPeerTyping(true)
      if (peerTypingClearRef.current) clearTimeout(peerTypingClearRef.current)
      peerTypingClearRef.current = setTimeout(() => setPeerTyping(false), 2200)
    }

    const onConnect = () => {
      join()
      load().then((data) => {
        if (data?.messages) setMessages(data.messages)
        if (data?.thread) setThreadMeta(data.thread)
      })
    }

    const onThreadUpdated = (payload) => {
      if (String(payload?.threadId) !== String(threadId)) return
      if (payload?.thread) setThreadMeta((prev) => ({ ...prev, ...payload.thread }))
    }

    sock.on('support:message', onMsg)
    sock.on('support:read', onRead)
    sock.on('support:typing', onTyping)
    sock.on('support:thread_updated', onThreadUpdated)
    sock.on('connect', onConnect)

    return () => {
      sock.emit('support:leave', { threadId })
      sock.off('support:message', onMsg)
      sock.off('support:read', onRead)
      sock.off('support:typing', onTyping)
      sock.off('support:thread_updated', onThreadUpdated)
      sock.off('connect', onConnect)
      if (peerTypingClearRef.current) clearTimeout(peerTypingClearRef.current)
    }
  }, [threadId, connected, currentUserId, load])

  useEffect(() => {
    const el = listRef.current
    if (!el || messages.length === 0) return
    const key = `${messages.length}:${messages[messages.length - 1]?.id || ''}`
    const isNew = key !== lastScrollKeyRef.current
    lastScrollKeyRef.current = key
    if (!isNew) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    if (!didInitialScrollRef.current || distanceFromBottom < 120) {
      el.scrollTop = el.scrollHeight
      didInitialScrollRef.current = true
    }
  }, [messages])

  const lastIncoming = [...messages]
    .reverse()
    .find((m) => m.sender_id !== currentUserId)?.id

  useEffect(() => {
    if (loading || !threadId) return
    if (isAdmin) {
      apiPost(`/api/admin/support/${threadId}/read`, {}).catch(() => {})
    } else {
      apiPost('/api/support/read', { threadId }).catch(() => {})
    }
  }, [threadId, lastIncoming, loading, isAdmin])

  const emitTyping = () => {
    const sock = getSocket()
    if (!sock || !threadId) return
    const now = Date.now()
    if (now - lastTypingEmitRef.current < 1500) return
    lastTypingEmitRef.current = now
    sock.emit('support:typing', { threadId })
  }

  const sendPayload = async ({ content = '', attachment = null }) => {
    if (!threadId) return
    if (!content.trim() && !attachment) return
    setSending(true)
    try {
      const body = {
        ...(isAdmin ? {} : { threadId }),
        content: content.trim(),
        ...(attachment ? { attachment } : {}),
      }
      const json = isAdmin
        ? await apiPost(`/api/admin/support/${threadId}/messages`, body)
        : await apiPost('/api/support/messages', body)
      if (json.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === json.message.id)
            ? prev
            : [...prev, json.message],
        )
      }
      setText('')
    } catch (e) {
      toast.error(e?.message || 'Failed to send')
      if (content) setText(content)
    }
    setSending(false)
  }

  const send = () => sendPayload({ content: text })

  const onPickFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !threadId) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Max file size is 5 MB')
      return
    }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const data = await apiUpload(uploadPath, fd)
      await sendPayload({
        content: text,
        attachment: data.attachment,
      })
    } catch (err) {
      toast.error(err?.message || 'Upload failed')
    }
    setUploading(false)
  }

  const lastMine = [...messages].reverse().find((m) => m.sender_id === currentUserId)
  const showCsat =
    !isAdmin &&
    threadMeta?.status === 'closed' &&
    threadMeta?.csat_score == null

  return (
    <div className="flex flex-col gap-3">
      {!isAdmin && showLiveStrip ? <LiveAdminsStrip compact /> : null}
      <div className="flex h-[min(68dvh,560px)] min-h-[320px] flex-col overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-teal-50 bg-teal-50/40 px-4 py-3">
          <Headphones size={16} className="text-teal-700" />
          <p className="text-sm font-semibold text-slate-800">{title}</p>
          {threadMeta?.status === 'closed' ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              Closed
            </span>
          ) : null}
        </div>
        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
          {loading ? (
            <p className="py-10 text-center text-xs text-slate-400">Loading…</p>
          ) : messages.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {isAdmin
                ? 'No messages yet.'
                : 'Say hello — our support team will reply here.'}
            </p>
          ) : (
            messages.map((m) => {
              const isMine = m.sender_id === currentUserId
              const fromAdmin = m.sender_kind === 'admin'
              const atts = Array.isArray(m.attachments) ? m.attachments : []
              return (
                <div
                  key={m.id}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      isMine
                        ? 'rounded-br-md bg-teal-600 text-white'
                        : fromAdmin
                          ? 'rounded-bl-md bg-sky-50 text-slate-800 ring-1 ring-sky-100'
                          : 'rounded-bl-md bg-slate-100 text-slate-800'
                    }`}
                  >
                    {!isMine && fromAdmin ? (
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                        Support
                      </p>
                    ) : null}
                    {m.content ? (
                      <p className="leading-relaxed whitespace-pre-wrap">
                        {m.content}
                      </p>
                    ) : null}
                    {atts.map((a) => (
                      <a
                        key={a.key || a.url}
                        href={a.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`mt-2 block overflow-hidden rounded-lg ${
                          isMine ? 'bg-teal-700/40' : 'bg-white ring-1 ring-slate-200'
                        }`}
                      >
                        {isImageMime(a.mime) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={a.url}
                            alt={a.name || 'attachment'}
                            className="max-h-40 w-full object-cover"
                          />
                        ) : (
                          <span
                            className={`flex items-center gap-2 px-3 py-2 text-xs font-medium ${
                              isMine ? 'text-teal-50' : 'text-slate-700'
                            }`}
                          >
                            <FileText size={14} />
                            {a.name || 'Document'}
                          </span>
                        )}
                      </a>
                    ))}
                    <p
                      className={`mt-1.5 flex items-center gap-1 text-[10px] ${
                        isMine ? 'text-teal-100' : 'text-slate-400'
                      }`}
                    >
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {isMine && lastMine?.id === m.id ? (
                        m.read_at ? (
                          <CheckCheck size={12} className="opacity-90" />
                        ) : (
                          <Check size={12} className="opacity-70" />
                        )
                      ) : null}
                    </p>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {peerTyping ? (
          <p className="px-4 pb-1 text-[11px] font-medium text-teal-700">
            {isAdmin ? 'Customer is typing…' : 'Support is typing…'}
          </p>
        ) : null}

        <SupportCsatPrompt
          threadId={threadId}
          visible={showCsat}
          onDone={(score) =>
            setThreadMeta((prev) =>
              prev
                ? {
                    ...prev,
                    csat_score: score,
                    csat_at: new Date().toISOString(),
                  }
                : prev,
            )
          }
        />

        {isAdmin && Array.isArray(cannedReplies) && cannedReplies.length ? (
          <div className="flex gap-1.5 overflow-x-auto border-t border-teal-50 px-3 py-2">
            {cannedReplies.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setText(r.body)}
                className="shrink-0 rounded-full border border-teal-100 bg-teal-50/80 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100"
              >
                {r.title}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex gap-2 border-t border-teal-50 p-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={onPickFile}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={sending || uploading || !threadId}
            className="rounded-xl border border-teal-100 px-3 py-2.5 text-teal-700 transition hover:bg-teal-50 disabled:opacity-40"
            aria-label="Attach file"
          >
            <Paperclip size={16} />
          </button>
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              emitTyping()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            placeholder={
              threadMeta?.status === 'closed' && !isAdmin
                ? 'Conversation closed'
                : 'Type your message…'
            }
            disabled={
              sending ||
              !threadId ||
              (!isAdmin && threadMeta?.status === 'closed')
            }
            className="flex-1 rounded-xl border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-200 disabled:opacity-50"
          />
          <button
            type="button"
            onClick={send}
            disabled={
              sending ||
              uploading ||
              !text.trim() ||
              !threadId ||
              (!isAdmin && threadMeta?.status === 'closed')
            }
            className="rounded-xl bg-teal-600 px-3.5 py-2.5 text-white transition hover:bg-teal-500 disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
