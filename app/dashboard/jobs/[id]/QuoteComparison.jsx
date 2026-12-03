'use client'

import { useState } from 'react'
import Link from 'next/link'
import { effectivePaymentTerms, formatCollectionWindow, formatMoney, isQuoteExpired } from '@/lib/quotes'

const MAX_COMPARISONS = 3

function carrierName(quote) {
  return quote.carrier?.public_name ?? quote.carrier_profiles?.public_name ?? 'Carrier'
}

export default function QuoteComparison({ quotes, jobId }) {
  const [selection, setSelection] = useState(null)
  const available = quotes
    .filter(quote => quote.status === 'pending' && !isQuoteExpired(quote))
    .sort((left, right) => Number(left.price) - Number(right.price))

  if (available.length < 2) return null

  const selected = selection === null
    ? available.slice(0, 2)
    : available.filter(quote => selection.includes(quote.id))

  function toggle(id) {
    const current = selected.map(quote => quote.id)
    setSelection(current.includes(id) ? current.filter(value => value !== id) : [...current, id])
  }

  const fields = [
    { label: 'Quoted price', getValue: quote => formatMoney(quote.price) },
    { label: 'Collection', getValue: formatCollectionWindow },
    { label: 'Payment timing', getValue: quote => effectivePaymentTerms(quote, quote.carrier).timeframes.join(', ') },
    { label: 'Payment methods', getValue: quote => effectivePaymentTerms(quote, quote.carrier).methods.join(', ') },
    { label: 'Carrier rating', getValue: quote => quote.carrier?.average_rating > 0 ? quote.carrier.average_rating + '/10' : '' },
    { label: 'Offer expires', getValue: quote => quote.expires_at ? new Date(quote.expires_at).toLocaleString('en-NZ', { timeZone: 'Pacific/Auckland' }) + ' NZ time' : '' },
    { label: 'Quote details from carrier', getValue: quote => quote.message },
  ]

  return (
    <details className="mb-5 rounded-xl border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">Compare available quotes</summary>
      <fieldset className="my-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <legend className="mb-2 text-slate-600">Select up to three quotes</legend>
        {available.map(quote => {
          const checked = selected.some(item => item.id === quote.id)
          return (
            <label key={quote.id} className="flex items-center gap-2">
              <input type="checkbox" checked={checked} disabled={!checked && selected.length >= MAX_COMPARISONS}
                onChange={() => toggle(quote.id)} />
              {carrierName(quote)} ? {formatMoney(quote.price)}
            </label>
          )
        })}
      </fieldset>
      {selected.length < 2 ? (
        <p className="text-sm text-slate-600">Select at least two quotes to compare them.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="p-3">Details</th>
                {selected.map(quote => <th scope="col" key={quote.id} className="p-3">{carrierName(quote)}</th>)}
              </tr>
            </thead>
            <tbody>
              {fields.map(field => (
                <tr key={field.label} className="border-t border-slate-100 align-top">
                  <th scope="row" className="p-3 font-medium text-slate-700">{field.label}</th>
                  {selected.map(quote => <td key={quote.id} className="whitespace-pre-wrap break-words p-3">{field.getValue(quote) || 'Ask carrier'}</td>)}
                </tr>
              ))}
              <tr className="border-t border-slate-100">
                <th scope="row" className="p-3 font-medium text-slate-700">Review offer</th>
                {selected.map(quote => (
                  <td key={quote.id} className="p-3">
                    <Link className="font-semibold text-teal-800 underline" href={'/dashboard/jobs/' + jobId + '/quotes/' + quote.id}>
                      View {carrierName(quote)}?s quote
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </details>
  )
}
