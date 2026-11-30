import { getDb } from '@/lib/db'

/** Email + first name for a user (from profiles — no auth.users). */
export async function getUserContact(userId) {
  try {
    const db = getDb()
    const { data: profile } = await db
      .from('profiles')
      .select('email, first_name')
      .eq('id', userId)
      .maybeSingle()
    if (!profile?.email) return null
    return {
      email: profile.email,
      firstName: profile.first_name || profile.email.split('@')[0],
    }
  } catch (err) {
    console.error('[getUserContact] lookup failed:', err.message)
    return null
  }
}
