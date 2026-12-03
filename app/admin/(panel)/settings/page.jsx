import { serverApiJson } from '@/lib/server-api'
import CompanySettingsForm from './CompanySettingsForm'
import { AdminOpsHero, AdminOpsPanel, AdminOpsShell } from '../_ui/AdminOpsChrome'

export const dynamic = 'force-dynamic'

export default async function AdminCompanySettingsPage() {
  const settings = await serverApiJson('/api/admin/company-settings')

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Platform rules"
        title="Company settings"
        description="Friendly controls for wallet rules used when carriers submit and accept quotes."
        stats={[
          {
            label: 'Platform fee',
            value: `${(Number(settings.platform_fee_rate) * 100).toFixed(2)}%`,
          },
          {
            label: 'Min wallet',
            value: `$${Number(settings.min_wallet_to_quote).toFixed(0)}`,
          },
          {
            label: 'Updated',
            value: settings.updated_at
              ? new Date(settings.updated_at).toLocaleDateString('en-NZ')
              : '—',
          },
        ]}
      />

      <AdminOpsPanel
        title="Wallet rules"
        subtitle="Changes apply to new quotes right away"
        className="max-w-2xl"
      >
        <CompanySettingsForm initial={settings} />
      </AdminOpsPanel>

      <div className="mt-4 max-w-2xl rounded-xl border border-teal-100 bg-teal-50/50 px-4 py-3 text-xs text-slate-600">
        Current values: fee{' '}
        <strong className="text-teal-800">
          {(Number(settings.platform_fee_rate) * 100).toFixed(2)}%
        </strong>
        · min wallet{' '}
        <strong className="text-teal-800">
          ${Number(settings.min_wallet_to_quote).toFixed(2)}
        </strong>
        {settings.updated_at && (
          <>
            {' '}
            · updated {new Date(settings.updated_at).toLocaleString('en-NZ')}
          </>
        )}
      </div>
    </AdminOpsShell>
  )
}
