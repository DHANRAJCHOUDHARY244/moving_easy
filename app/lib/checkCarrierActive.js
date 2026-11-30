import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
export async function getActiveCarrier() {
  const user = await getAuthUser()
  if (!user) return { user: null, carrier: null }
  const supabase = await createClient()
  const { data: carrier } = await supabase
    .from('carrier_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return { user, carrier, supabase }
}
