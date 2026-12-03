import Link from 'next/link'
import { BarChart3 } from 'lucide-react'
import { serverApiJson } from '@/lib/server-api'
import { getAdminProfile } from '@/lib/require-admin'
import {
  AdminOpsHero,
  AdminOpsShell,
} from '../_ui/AdminOpsChrome'
import LiveAdminsStrip from '@/components/support/LiveAdminsStrip'
import SupportInboxClient from './SupportInboxClient'

export const dynamic = 'force-dynamic'

export default async function AdminSupportPage({ searchParams }) {
  const admin = await getAdminProfile()
  const currentUserId = admin?.user?.id || admin?.profile?.id
  const sp = await searchParams
  const status = sp?.status === 'closed' ? 'closed' : 'open'
  const threadId = typeof sp?.thread === 'string' ? sp.thread : null

  const list = await serverApiJson(
    `/api/admin/support?status=${status}&pageSize=50`,
  )
  const facets = list.facets || {}

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Help desk"
        title="Support inbox"
        description="Reply to customers and carriers. Live staff avatars update as agents connect."
        stats={[
          { label: 'Open', value: facets.open ?? list.total ?? 0 },
          { label: 'Unassigned', value: facets.unassigned ?? 0 },
          { label: 'Unread', value: facets.unread ?? 0 },
          {
            label: 'SLA risk',
            value:
              (facets.sla?.breached || 0) + (facets.sla?.due_soon || 0),
          },
        ]}
        actions={
          <Link
            href="/admin/support/ops"
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
          >
            <BarChart3 size={13} /> Support ops
          </Link>
        }
      />
      <div className="mb-4">
        <LiveAdminsStrip title="Agents online now" />
      </div>
      <SupportInboxClient
        initialThreads={list.threads || []}
        initialStatus={status}
        initialThreadId={threadId}
        initialFacets={facets}
        currentUserId={currentUserId}
      />
    </AdminOpsShell>
  )
}
