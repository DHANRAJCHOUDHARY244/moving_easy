import { getCompanySettings } from '@/lib/company-settings'
import CompanySettingsForm from './CompanySettingsForm'

export const dynamic = 'force-dynamic'

export default async function AdminCompanySettingsPage() {
  const settings = await getCompanySettings()

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <p className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
          Platform
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Company settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure wallet rules used when carriers submit and accept quotes.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <CompanySettingsForm initial={settings} />
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        Current values: fee{' '}
        <strong className="text-slate-700">
          {(settings.platform_fee_rate * 100).toFixed(2)}%
        </strong>
        · min wallet{' '}
        <strong className="text-slate-700">
          ${Number(settings.min_wallet_to_quote).toFixed(2)}
        </strong>
        {settings.updated_at && (
          <>
            {' '}
            · updated {new Date(settings.updated_at).toLocaleString('en-NZ')}
          </>
        )}
      </div>
    </div>
  )
}
