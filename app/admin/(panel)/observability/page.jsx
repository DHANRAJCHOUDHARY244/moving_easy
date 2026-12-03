import { serverApiJson } from '@/lib/server-api'
import ObservabilityClient from './ObservabilityClient'

export const dynamic = 'force-dynamic'

export default async function AdminObservabilityPage() {
  let initial = null
  try {
    initial = await serverApiJson('/api/admin/observability')
  } catch (err) {
    console.error('[admin/observability]', err?.message || err)
  }

  return <ObservabilityClient initial={initial} />
}
