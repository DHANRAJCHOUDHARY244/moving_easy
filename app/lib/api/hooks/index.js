'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, apiDelete, apiGet, apiPatch, apiPost, apiUpload } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'

export function useMeQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiGet('/api/auth/me'),
    ...options,
  })
}

export function useNotificationsQuery(params = {}, options = {}) {
  const q = new URLSearchParams()
  if (params.limit != null) q.set('limit', String(params.limit))
  if (params.offset != null) q.set('offset', String(params.offset))
  if (params.unreadOnly) q.set('unreadOnly', '1')
  const qs = q.toString()
  return useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: () => apiGet(`/api/notifications${qs ? `?${qs}` : ''}`),
    ...options,
  })
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiPost('/api/notifications/mark-read', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useClearNotifications() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiPost('/api/notifications/clear', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useLoginMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiPost('/api/auth/login', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.me })
      qc.invalidateQueries({ queryKey: ['pages'] })
    },
  })
}

export function useLogoutMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => apiPost('/api/auth/logout', {}),
    onSuccess: () => {
      qc.clear()
    },
  })
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (body) => apiPost('/api/auth/register', body),
  })
}

export function usePageQuery(key, path, options = {}) {
  return useQuery({
    queryKey: key,
    queryFn: () => apiGet(path),
    ...options,
  })
}

export function useChatMessagesQuery(conversationId, options = {}) {
  return useQuery({
    queryKey: queryKeys.chat.messages(conversationId),
    queryFn: () =>
      apiGet(`/api/chat/messages?conversationId=${encodeURIComponent(conversationId)}`),
    enabled: !!conversationId,
    ...options,
  })
}

export function usePostChatMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiPost('/api/chat/messages', body),
    onSuccess: (_d, vars) => {
      if (vars?.conversationId) {
        qc.invalidateQueries({
          queryKey: queryKeys.chat.messages(vars.conversationId),
        })
      }
    },
  })
}

export function useAcceptQuoteMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiPost('/api/quotes/accept', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pages'] })
    },
  })
}

export function useApiMutation(method, pathBuilder, invalidate = [['pages']]) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars) => {
      const path = typeof pathBuilder === 'function' ? pathBuilder(vars) : pathBuilder
      if (method === 'UPLOAD') return apiUpload(path, vars.formData, vars.method || 'POST')
      if (method === 'PATCH') return apiPatch(path, vars.body ?? vars)
      if (method === 'DELETE') return apiDelete(path, vars.body)
      if (method === 'POST') return apiPost(path, vars.body ?? vars)
      return api(path, { method, body: vars.body ?? vars })
    },
    onSuccess: () => {
      for (const key of invalidate) {
        qc.invalidateQueries({ queryKey: key })
      }
    },
  })
}

export { api, apiGet, apiPost, apiPatch, apiDelete, apiUpload, queryKeys }
