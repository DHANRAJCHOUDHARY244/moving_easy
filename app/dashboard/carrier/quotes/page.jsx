import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import QuoteBoard from './QuoteBoard'

export default async function CarrierQuotesPage() {
  const user = await getAuthUser()
  if (!user) redirect('/login')

  const { rows } = await serverApiJson('/api/pages/carrier-quotes')

  return <QuoteBoard rows={rows ?? []} />
}