import { serverApiJson } from '@/lib/server-api'
import SupportOpsClient from './SupportOpsClient'

export const dynamic = 'force-dynamic'

export default async function SupportOpsPage() {
  let initial = null
  try {
    initial = await serverApiJson('/api/admin/support/ops')
  } catch (err) {
    console.error('[admin/support/ops]', err?.message || err)
  }
  return <SupportOpsClient initial={initial} />
}
