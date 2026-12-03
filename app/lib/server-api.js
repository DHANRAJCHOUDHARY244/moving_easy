import { cookies } from 'next/headers'

/**
 * Server-side fetch to Express (direct BACKEND_URL, not via browser proxy).
 * Forwards the incoming request cookies for JWT auth.
 */
export function backendBaseUrl() {
  return (
    process.env.BACKEND_URL ||
    process.env.API_PROXY_TARGET ||
    'http://127.0.0.1:4000'
  ).replace(/\/$/, '')
}

export async function serverApi(path, init = {}) {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ')

  const url = path.startsWith('http')
    ? path
    : `${backendBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`

  const headers = new Headers(init.headers || {})
  if (cookieHeader) headers.set('cookie', cookieHeader)
  if (!headers.has('accept')) headers.set('accept', 'application/json')

  const res = await fetch(url, {
    ...init,
    headers,
    cache: 'no-store',
  })

  return res
}

export async function serverApiJson(path, init = {}) {
  const res = await serverApi(path, init)
  if (res.status === 204) return { ok: true, status: 204, data: null }
  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { raw: text }
    }
  }
  if (!res.ok) {
    const msg =
      data?.error?.message ||
      (typeof data?.error === 'string' ? data.error : null) ||
      data?.message ||
      `HTTP ${res.status}`
    const err = new Error(msg)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}
