import { Suspense } from 'react'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import WalletTopup from './WalletTopupButton'
import { getCompanySettings } from '@/lib/company-settings'
import ListPagination from '@/components/ListPagination'
import { parseListPage } from '@/lib/list-pagination'

export default async function CarrierWalletPage({ searchParams }) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) redirect('/login')

  const sp = await searchParams
  let { page, pageSize } = parseListPage(sp)

  const { data: carrier } = await supabase
    .from('carrier_profiles')
    .select('wallet_balance, public_name')
    .eq('id', user.id)
    .single()

  const { count } = await supabase
    .from('wallet_transactions')
    .select('*', { count: 'exact', head: true })
    .eq('carrier_id', user.id)

  const total = count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  if (page > totalPages && total > 0) page = totalPages

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  const { data: transactions } = await supabase
    .from('wallet_transactions')
    .select('*')
    .eq('carrier_id', user.id)
    .order('created_at', { ascending: false })
    .range(from, to)

  const company = await getCompanySettings()
  const balance = carrier?.wallet_balance ?? 0
  const minWallet = company.min_wallet_to_quote
  const feePct = Math.round(company.platform_fee_rate * 10000) / 100

  return (
    <div className="mx-auto max-w-2xl py-2 sm:py-6">
      <div className="mb-6 rounded-2xl bg-gray-900 p-5 text-white sm:p-8">
        <p className="mb-1 text-sm text-gray-400">Available balance</p>
        <p className="text-3xl font-black sm:text-4xl">${balance.toFixed(2)}</p>
        <p className="mt-2 text-xs text-gray-500">
          A minimum balance of ${Number(minWallet).toFixed(2)} is required to
          submit quotes. A {feePct}% platform fee is deducted when your quote is
          accepted.
        </p>
      </div>

      {balance < minWallet && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-5 py-4">
          <span className="mt-0.5 shrink-0 text-blue-500">
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
              />
            </svg>
          </span>
          <p className="text-sm text-blue-800">
            {balance <= 0
              ? `Your balance is $0.00 or below. You need at least $${Number(minWallet).toFixed(2)} to submit quotes.`
              : `You need $${(minWallet - balance).toFixed(2)} more to reach the $${Number(minWallet).toFixed(2)} minimum for submitting quotes.`}
          </p>
        </div>
      )}

      <div className="mb-6 rounded-xl border bg-white p-6">
        <h2 className="mb-4 text-lg font-bold">Add funds</h2>
        <p className="mb-4 text-sm text-gray-500">
          Top up your wallet via Stripe. A minimum balance of $1.00 is needed to
          submit quotes.
        </p>
        <Suspense fallback={null}>
          <WalletTopup />
        </Suspense>
      </div>

      <div className="rounded-xl border bg-white p-6">
        <h2 className="mb-4 text-lg font-bold">Transaction history</h2>
        {!transactions?.length ? (
          <p className="text-sm text-gray-400">No transactions yet.</p>
        ) : (
          <>
            <div className="space-y-3">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between border-b border-gray-50 py-2 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {tx.description}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <p
                    className={`text-sm font-bold ${tx.type === 'topup' ? 'text-green-600' : 'text-red-500'}`}
                  >
                    {tx.type === 'topup' ? '+' : '-'}${tx.amount}
                  </p>
                </div>
              ))}
            </div>
            <ListPagination
              basePath="/dashboard/carrier/wallet"
              page={page}
              pageSize={pageSize}
              total={total}
            />
          </>
        )}
      </div>
    </div>
  )
}
