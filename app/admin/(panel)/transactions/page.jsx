import { serverApiJson } from '@/lib/server-api'
import AdminPagination, { parseAdminPage } from '../AdminPagination'
import {
  AdminOpsHero,
  AdminOpsPanel,
  AdminOpsPrimaryButton,
  AdminOpsShell,
} from '../_ui/AdminOpsChrome'

const TYPE_STYLES = {
  topup: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  fee_deduction: 'bg-rose-100 text-rose-700 ring-rose-200',
  refund: 'bg-sky-100 text-sky-800 ring-sky-200',
}

const TYPE_LABELS = {
  topup: 'Top-up',
  fee_deduction: 'Platform fee',
  refund: 'Refund',
}

export default async function AdminTransactionsPage({ searchParams }) {
  const sp = await searchParams
  let { page, pageSize } = parseAdminPage(sp, {
    defaultSize: 10,
    sizes: [10, 25, 50],
  })
  const qs = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })

  const data = await serverApiJson(`/api/pages/admin-transactions?${qs}`)
  page = data.page ?? page
  pageSize = data.pageSize ?? pageSize
  const totalTopups = data.totalTopups ?? 0
  const totalFees = data.totalFees ?? 0
  const total = data.total ?? 0
  const transactions = data.transactions ?? []

  return (
    <AdminOpsShell>
      <AdminOpsHero
        eyebrow="Wallet ledger"
        title="Transactions"
        description="A clear view of top-ups, platform fees, and refunds across carrier wallets."
        stats={[
          { label: 'Top-ups', value: `$${totalTopups.toFixed(0)}` },
          { label: 'Fees', value: `$${totalFees.toFixed(0)}` },
          { label: 'Rows', value: total },
          { label: 'Page', value: page },
        ]}
      />

      <AdminOpsPanel
        title="Page size"
        className="mb-5"
        action={
          <form className="flex items-center gap-2">
            <select
              name="pageSize"
              defaultValue={String(pageSize)}
              className="rounded-xl border border-teal-100 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-200"
            >
              {[10, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
            <AdminOpsPrimaryButton type="submit" className="!py-2">
              Apply
            </AdminOpsPrimaryButton>
          </form>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
            <p className="text-2xl font-bold text-emerald-700">
              ${totalTopups.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-slate-500">Total top-ups</p>
          </div>
          <div className="rounded-xl border border-rose-100 bg-rose-50/70 p-4">
            <p className="text-2xl font-bold text-rose-600">
              ${totalFees.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-slate-500">Platform fees</p>
          </div>
          <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4">
            <p className="text-2xl font-bold text-teal-800">{total}</p>
            <p className="mt-1 text-sm text-slate-500">All transactions</p>
          </div>
        </div>
      </AdminOpsPanel>

      {!transactions?.length ? (
        <div className="rounded-2xl border border-dashed border-teal-200 bg-white/80 py-20 text-center text-sm text-slate-500">
          No transactions yet.
        </div>
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-2xl border border-teal-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
                      TYPE_STYLES[tx.type] ??
                      'bg-slate-100 text-slate-500 ring-slate-200'
                    }`}
                  >
                    {TYPE_LABELS[tx.type] ?? tx.type}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      tx.type === 'topup' ? 'text-emerald-600' : 'text-rose-500'
                    }`}
                  >
                    {tx.type === 'topup' ? '+' : '-'}$
                    {Number(tx.amount).toFixed(2)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-slate-700">
                  {tx.description || '—'}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="truncate font-mono">
                    {tx.carrier_id
                      ? tx.carrier_id.slice(0, 8) + '…'
                      : 'No carrier'}
                  </span>
                  <span className="shrink-0 whitespace-nowrap">
                    {new Date(tx.created_at).toLocaleDateString('en-NZ', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-teal-50 bg-teal-50/60">
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Type
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Description
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Carrier
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Amount
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-teal-50">
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-teal-50/40"
                    >
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            TYPE_STYLES[tx.type] ??
                            'bg-slate-100 text-slate-500 ring-slate-200'
                          }`}
                        >
                          {TYPE_LABELS[tx.type] ?? tx.type}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate px-5 py-4 text-slate-600">
                        {tx.description}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-400">
                        {tx.carrier_id
                          ? tx.carrier_id.slice(0, 8) + '...'
                          : '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span
                          className={`font-bold ${
                            tx.type === 'topup'
                              ? 'text-emerald-600'
                              : 'text-rose-500'
                          }`}
                        >
                          {tx.type === 'topup' ? '+' : '-'}$
                          {Number(tx.amount).toFixed(2)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-xs text-slate-500">
                        {new Date(tx.created_at).toLocaleDateString('en-NZ', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <AdminPagination
            basePath="/admin/transactions"
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </>
      )}
    </AdminOpsShell>
  )
}
