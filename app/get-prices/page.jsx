import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import GetPricesClient from './GetPricesClient'

export const metadata = {
  title: 'Get Prices',
}

export default async function GetPricesPage() {
  const user = await getAuthUser()

  if (!user) redirect('/login')

  try {
    const { isCarrier } = await serverApiJson('/api/pages/get-prices-gate')
    if (isCarrier) redirect('/dashboard/carrier')
  } catch {
  }

  return <GetPricesClient />
}