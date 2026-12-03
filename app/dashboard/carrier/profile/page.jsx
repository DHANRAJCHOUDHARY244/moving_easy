import { getAuthUser } from '@/lib/auth'
import { serverApiJson } from '@/lib/server-api'
import { redirect } from 'next/navigation'
import CarrierProfileForm from './CarrierProfileForm'

export default async function CarrierProfilePage() {
  const user = await getAuthUser()
  if (!user) redirect('/login')

  let carrier = null
  try {
    const data = await serverApiJson('/api/pages/carrier-profile')
    carrier = data.carrier
  } catch (err) {
    if (err.status === 404) {
      return (
        <p className="py-20 text-center text-gray-400">Carrier profile not found.</p>
      )
    }
    throw err
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-bold mb-2">My Profile</h1>
      <p className="text-sm text-gray-400 mb-8">
        Update your public profile to attract more customers.
      </p>
      <CarrierProfileForm carrier={carrier} />
    </div>
  )
}