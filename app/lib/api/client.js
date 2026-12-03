import { apiFetch } from '@/lib/auth-client'

export class ApiError extends Error {
  constructor(message, { status, data } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

async function parseBody(res) {
  if (res.status === 204) return null
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return { raw: text }
  }
}

/**
 * Browser API client — same-origin `/api/*` (proxied to Express).
 */
export async function api(path, { method = 'GET', body, headers, formData } = {}) {
  const opts = {
    method,
    headers: { ...(headers || {}) },
  }

  if (formData) {
    opts.body = formData
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json'
    opts.body = typeof body === 'string' ? body : JSON.stringify(body)
  }

  const res = await apiFetch(path, opts)
  const data = await parseBody(res)
  if (!res.ok) {
    // Express envelope: { success:false, error:{ code, message, details } }
    const envelope = data?.error && typeof data.error === 'object' ? data.error : null
    const message =
      envelope?.message ||
      (typeof data?.error === 'string' ? data.error : null) ||
      data?.message ||
      `HTTP ${res.status}`
    const normalized = {
      ...(data && typeof data === 'object' ? data : {}),
      code: envelope?.code || data?.code,
      error: message,
      ...(envelope?.details && typeof envelope.details === 'object'
        ? envelope.details
        : {}),
    }
    throw new ApiError(message, {
      status: res.status,
      data: normalized,
    })
  }
  return data
}

export const apiGet = (path) => api(path)
export const apiPost = (path, body) => api(path, { method: 'POST', body })
export const apiPatch = (path, body) => api(path, { method: 'PATCH', body })
export const apiDelete = (path, body) => api(path, { method: 'DELETE', body })
export const apiUpload = (path, formData, method = 'POST') =>
  api(path, { method, formData })
