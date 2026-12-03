import Link from 'next/link'
import { ArrowLeft, Braces, Fingerprint, UserRound } from 'lucide-react'
import { notFound } from 'next/navigation'
import { serverApiJson } from '@/lib/server-api'
import {
  ActionBadge,
  AdminOpsGhostButton,
  AdminOpsHero,
  AdminOpsPanel,
  AdminOpsShell,
} from '../../_ui/AdminOpsChrome'

export const dynamic = 'force-dynamic'

function JsonPane({ title, value, tone = 'teal' }) {
  const tones = {
    teal: 'border-teal-100 from-teal-50/40',
    rose: 'border-rose-100 from-rose-50/40',
    emerald: 'border-emerald-100 from-emerald-50/40',
  }
  return (
    <div
      className={`overflow-hidden rounded-2xl border bg-gradient-to-br to-white shadow-sm ${tones[tone] || tones.teal}`}
    >
      <div className="flex items-center justify-between border-b border-teal-50/80 bg-white/80 px-4 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-700">
          {title}
        </p>
        <Braces size={14} className="text-teal-500" />
      </div>
      <pre className="max-h-[28rem] overflow-auto p-4 text-[12px] leading-relaxed text-slate-700">
        {value == null ? 'null' : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  )
}

export default async function AdminAuditDetailPage({ params }) {
  const { id } = await params
  let row
  try {
    row = await serverApiJson(`/api/admin/audit/${id}`)
  } catch {
    notFound()
  }
  if (!row?.id) notFound()

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Event detail"
        title={
          <>
            Activity
            {row.numericId != null ? (
              <span className="ml-2 text-teal-600">#{row.numericId}</span>
            ) : null}
          </>
        }
        description={`${row.action} on ${row.entity} · ${
          row.created_at
            ? new Date(row.created_at).toLocaleString('en-NZ')
            : 'unknown time'
        }`}
        actions={
          <AdminOpsGhostButton as={Link} href="/admin/audit">
            <ArrowLeft size={16} />
            Back to trail
          </AdminOpsGhostButton>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <AdminOpsPanel className="lg:col-span-1" title="What happened">
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Action
              </p>
              <div className="mt-1.5">
                <ActionBadge action={row.action} />
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Area
              </p>
              <p className="mt-1 font-mono text-sm text-slate-700">
                {row.entity}
              </p>
            </div>
            <div className="rounded-xl bg-teal-50/70 p-3 ring-1 ring-teal-100">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-teal-700">
                <Fingerprint size={12} />
                Record
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {row.documentNumericId != null
                  ? `#${row.documentNumericId}`
                  : 'No number'}
              </p>
              <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
                {row.documentId || '—'}
              </p>
            </div>
            <div className="rounded-xl bg-sky-50/70 p-3 ring-1 ring-sky-100">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-sky-700">
                <UserRound size={12} />
                Who
              </div>
              <p className="text-sm font-semibold capitalize text-slate-800">
                {row.actorRole || 'system'}
              </p>
              <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
                {row.actorId || '—'}
              </p>
            </div>
          </div>
        </AdminOpsPanel>

        <AdminOpsPanel
          className="lg:col-span-2"
          title="Extra context"
          subtitle="Helpful details attached to this change"
        >
          <JsonPane title="meta" value={row.meta} tone="teal" />
        </AdminOpsPanel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">Before</p>
          <JsonPane title="before" value={row.before} tone="rose" />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">After</p>
          <JsonPane title="after" value={row.after} tone="emerald" />
        </div>
      </div>
    </AdminOpsShell>
  )
}
