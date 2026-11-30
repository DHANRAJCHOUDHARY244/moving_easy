import { getDb } from '@/lib/db'

const DEFAULTS = {
  is_active: true,
  deactivated_at: null,
  deactivated_reason: null,
  must_change_password: false,
}

export async function getAccountFlags(userId) {
  if (!userId) return { ...DEFAULTS }
  const db = getDb()
  const { data } = await db
    .from('account_flags')
    .select(
      'is_active, deactivated_at, deactivated_reason, must_change_password',
    )
    .eq('user_id', userId)
    .maybeSingle()
  if (!data) return { ...DEFAULTS }
  return {
    is_active: data.is_active !== false,
    deactivated_at: data.deactivated_at,
    deactivated_reason: data.deactivated_reason,
    must_change_password: !!data.must_change_password,
  }
}

export async function upsertAccountFlags(userId, patch) {
  const db = getDb()
  const current = await getAccountFlags(userId)
  const next = {
    user_id: userId,
    is_active: patch.is_active ?? current.is_active,
    deactivated_at:
      patch.deactivated_at !== undefined
        ? patch.deactivated_at
        : current.deactivated_at,
    deactivated_reason:
      patch.deactivated_reason !== undefined
        ? patch.deactivated_reason
        : current.deactivated_reason,
    must_change_password:
      patch.must_change_password !== undefined
        ? patch.must_change_password
        : current.must_change_password,
    updated_at: new Date().toISOString(),
  }
  const { error } = await db.from('account_flags').upsert(next, {
    onConflict: 'user_id',
  })
  if (error) throw error

  // Keep profiles lifecycle columns in sync when present (012 added them)
  await db
    .from('profiles')
    .update({
      is_active: next.is_active,
      must_change_password: next.must_change_password,
      deactivated_at: next.deactivated_at,
      deactivated_reason: next.deactivated_reason,
    })
    .eq('id', userId)
  // Ignore column errors — account_flags remains source of truth for auth

  return next
}

export async function getCarrierReviewMeta(carrierId) {
  const db = getDb()
  const { data } = await db
    .from('carrier_review_meta')
    .select('rejection_reason, resubmitted_at')
    .eq('carrier_id', carrierId)
    .maybeSingle()
  return {
    rejection_reason: data?.rejection_reason || null,
    resubmitted_at: data?.resubmitted_at || null,
  }
}

export async function upsertCarrierReviewMeta(carrierId, patch) {
  const db = getDb()
  const current = await getCarrierReviewMeta(carrierId)
  const next = {
    carrier_id: carrierId,
    rejection_reason:
      patch.rejection_reason !== undefined
        ? patch.rejection_reason
        : current.rejection_reason,
    resubmitted_at:
      patch.resubmitted_at !== undefined
        ? patch.resubmitted_at
        : current.resubmitted_at,
  }
  const { error } = await db.from('carrier_review_meta').upsert(next, {
    onConflict: 'carrier_id',
  })
  if (error) throw error
  return next
}
