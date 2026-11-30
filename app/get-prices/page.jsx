import { redirect } from 'next/navigation'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import GetPricesClient from './GetPricesClient'

export const metadata = {
  title: 'Get Prices',
}

export default async function GetPricesPage() {
  const user = await getAuthUser()
  const supabase = await createClient()

  if (!user) redirect('/login')

  const { data: carrierProfile } = await supabase
    .from('carrier_profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()

  if (carrierProfile) redirect('/dashboard/carrier')

  return <GetPricesClient />
}
