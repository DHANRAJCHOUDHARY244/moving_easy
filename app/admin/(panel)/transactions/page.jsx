import { createServiceClient } from '@/lib/db'
import { connectMongo } from '@/lib/mongo'
import { WalletTransaction } from '@/models/WalletTransaction'
import AdminPagination, { parseAdminPage } from '../AdminPagination'

const TYPE_STYLES = {
  topup: 'bg-green-100 text-green-700',
  fee_deduction: 'bg-red-100 text-red-600',
  refund: 'bg-blue-100 text-blue-700',
}

const TYPE_LABELS = {
  topup: '⬆️ Top-up',
  fee_deduction: '💸 Platform Fee',
  refund: '↩️ Refund',
}

export default async function AdminTransactionsPage({ searchParams }) {
  const sp = await searchParams
  let { page, pageSize } = parseAdminPage(sp, {
    defaultSize: 10,
    sizes: [10, 25, 50],
  })
  const supabase = createServiceClient()

  await connectMongo()
  const [topupAgg, feeAgg, totalCount] = await Promise.all([
    WalletTransaction.aggregate([
      { $match: { type: 'topup', deletedAt: null } },
      { $group: { _id: null, sum: { $sum: '$amount' }, n: { $sum: 1 } } },
    ]),
    WalletTransaction.aggregate([
      { $match: { type: 'fee_deduction', deletedAt: null } },
      { $group: { _id: null, sum: { $sum: '$amount' }, n: { $sum: 1 } } },
    ]),
    WalletTransaction.countDocuments({ deletedAt: null }),
  ])

  const totalTopups = Number(topupAgg[0]?.sum || 0)
  const totalFees = Number(feeAgg[0]?.sum || 0)
  const total = totalCount || 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  if (page > totalPages && total > 0) page = totalPages

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data: transactions } = await supabase
    .from('wallet_transactions')
    .select('*')
    .order('created_at', { ascending: false })
    .range(from, to)

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-bold">Transactions</h1>
        <form className="flex items-center gap-2">
          <select
            name="pageSize"
            defaultValue={String(pageSize)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white"
          >
            Apply
          </button>
        </form>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-green-200 bg-green-50 p-5">
          <p className="text-2xl font-bold text-green-700">
            ${totalTopups.toFixed(2)}
          </p>
          <p className="mt-1 text-sm text-gray-500">Total top-ups</p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-2xl font-bold text-red-600">
            ${totalFees.toFixed(2)}
          </p>
          <p className="mt-1 text-sm text-gray-500">Platform fees collected</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-2xl font-bold text-gray-900">{total}</p>
          <p className="mt-1 text-sm text-gray-500">Total transactions</p>
        </div>
      </div>

      {!transactions?.length ? (
        <p className="py-20 text-center text-sm text-gray-400">
          No transactions yet.
        </p>
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      TYPE_STYLES[tx.type] ?? 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {TYPE_LABELS[tx.type] ?? tx.type}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      tx.type === 'topup' ? 'text-green-600' : 'text-red-500'
                    }`}
                  >
                    {tx.type === 'topup' ? '+' : '-'}$
                    {Number(tx.amount).toFixed(2)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-zinc-700">
                  {tx.description || '—'}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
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

          <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Type
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Description
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Carrier ID
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Amount
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            TYPE_STYLES[tx.type] ?? 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {TYPE_LABELS[tx.type] ?? tx.type}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate px-5 py-4 text-gray-500">
                        {tx.description}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-gray-400">
                        {tx.carrier_id
                          ? tx.carrier_id.slice(0, 8) + '...'
                          : '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span
                          className={`font-bold ${
                            tx.type === 'topup'
                              ? 'text-green-600'
                              : 'text-red-500'
                          }`}
                        >
                          {tx.type === 'topup' ? '+' : '-'}$
                          {Number(tx.amount).toFixed(2)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right text-xs text-gray-400">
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
    </div>
  )
}
