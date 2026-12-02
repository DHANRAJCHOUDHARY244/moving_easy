import { createServiceClient } from '@/lib/db'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import ReviewButton from './ReviewButton'
import ApprovalButtons from '../ApprovalButtons'
import { privateFileUrl } from '@/lib/upload-rules'
import { loadChecklist } from '@/lib/carrier-profile'
import RemindButton from './RemindButton'
import { getCarrierReviewMeta } from '@/lib/account-flags'
import PaginatedItems from '@/components/PaginatedItems'

export default async function CarrierDetailPage({ params }) {
  const { id } = await params
  const supabase = createServiceClient()

  const { data: carrier } = await supabase
    .from('carrier_profiles')
    .select('*')
    .eq('id', id)
    .single()

  if (!carrier) {
    return (
      <div>
        <Link
          href="/admin/carriers"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ChevronLeft size={16} />
          Back to carriers
        </Link>
        <p className="text-gray-400 text-sm">Carrier not found.</p>
      </div>
    )
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, phone, first_name, last_name, role, created_at')
    .eq('id', id)
    .maybeSingle()

  const authEmail = profile?.email || null
  const authPhone = profile?.phone || null

  const [{ data: documents }, { data: insurance }, { data: telephones }] =
    await Promise.all([
      supabase
        .from('carrier_documents')
        .select('*')
        .eq('carrier_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('carrier_insurance')
        .select('*')
        .eq('carrier_id', id)
        .order('created_at', { ascending: false }),
      supabase.from('carrier_telephones').select('*').eq('carrier_id', id),
    ])

  const email = authEmail || '—'
  const phone =
    carrier.phone ||
    authPhone ||
    profile?.phone ||
    telephones?.[0]?.number ||
    telephones?.[0]?.phone ||
    '—'

  // Parse photos array from carrier_profiles
  const photos = Array.isArray(carrier.photos) ? carrier.photos : []
  const checklist = await loadChecklist(carrier.id)
  const reviewMeta = await getCarrierReviewMeta(carrier.id)
  const categories = Array.isArray(carrier.service_categories)
    ? carrier.service_categories
    : []
  const cities = Array.isArray(carrier.service_cities) ? carrier.service_cities : []

  return (
    <div>
      <Link
        href="/admin/carriers"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
      >
        <ChevronLeft size={16} />
        Back to carriers
      </Link>

      {carrier.application_status === 'rejected' && reviewMeta.rejection_reason && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <strong>Rejection reason:</strong> {reviewMeta.rejection_reason}
        </div>
      )}

      {/* Primary approve / reject bar for pending applications */}
      {carrier.application_status === 'pending' && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="font-semibold text-amber-900 text-sm">Pending application</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Approval is blocked until the carrier checklist is 100% complete
              (documents, photos, phone, insurance, description).
            </p>
            {!checklist.complete && (
              <p className="text-xs text-red-700 mt-2 font-medium">
                Incomplete: {checklist.missing.map((i) => i.label).join(' · ')}
              </p>
            )}
          </div>
          <ApprovalButtons
            carrierId={carrier.id}
            currentStatus={carrier.application_status}
          />
        </div>
      )}

      {/* Profile section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-start justify-between mb-4 gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {carrier.public_name}
            </h1>
            {(profile?.first_name || profile?.last_name) && (
              <p className="text-sm text-gray-500 mt-0.5">
                {[profile.first_name, profile.last_name].filter(Boolean).join(' ')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href={`/admin/members/${id}`}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Member profile / change role
            </Link>
            <span
              className={`inline-block text-xs font-semibold px-2.5 py-1.5 rounded-full ${
                carrier.application_status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : carrier.application_status === 'pending'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
              }`}
            >
              {carrier.application_status}
            </span>
            {carrier.application_status !== 'pending' && (
              <ApprovalButtons
                carrierId={carrier.id}
                currentStatus={carrier.application_status}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-400 mb-0.5">Email</p>
            <p className="text-gray-800">{email}</p>
          </div>
          <div>
            <p className="text-gray-400 mb-0.5">Phone</p>
            <p className="text-gray-800">{phone}</p>
          </div>
          <div>
            <p className="text-gray-400 mb-0.5">Company</p>
            <p className="text-gray-800">
              {carrier.legal_company_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-gray-400 mb-0.5">NZBN / GST</p>
            <p className="text-gray-800">
              {[carrier.nzbn, carrier.gst_number].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
          <div>
            <p className="text-gray-400 mb-0.5">Location</p>
            <p className="text-gray-800">
              {[carrier.city, carrier.region, carrier.postcode]
                .filter(Boolean)
                .join(', ') || '—'}
            </p>
          </div>
          <div>
            <p className="text-gray-400 mb-0.5">Wallet balance</p>
            <p className="text-gray-800">
              ${Number(carrier.wallet_balance ?? 0).toFixed(2)}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-gray-400 mb-0.5">Service categories</p>
            <p className="text-gray-800">
              {categories.length ? categories.join(', ') : '—'}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-gray-400 mb-0.5">Service cities</p>
            <p className="text-gray-800">
              {cities.length ? cities.join(', ') : '—'}
            </p>
          </div>
          {(carrier.address_line1 || carrier.city) && (
            <div className="sm:col-span-2">
              <p className="text-gray-400 mb-0.5">Business address</p>
              <p className="text-gray-800">
                {[
                  carrier.address_line1,
                  carrier.address_line2,
                  carrier.city,
                  carrier.region,
                  carrier.postcode,
                  carrier.country,
                ]
                  .filter(Boolean)
                  .join(', ') || '—'}
              </p>
            </div>
          )}
          {telephones?.length > 0 && (
            <div className="sm:col-span-2">
              <p className="text-gray-400 mb-0.5">Telephones</p>
              <p className="text-gray-800">
                {telephones
                  .map((t) => t.number || t.phone || t.telephone)
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </p>
            </div>
          )}
          <div className="sm:col-span-2">
            <p className="text-gray-400 mb-0.5">Profile Description</p>
            <p className="text-gray-800 whitespace-pre-wrap">
              {carrier.profile_description || '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Profile completeness — what the carrier still needs before quoting */}
      <div
        className={`rounded-xl border p-5 mb-6 ${
          checklist.complete ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-gray-900">
            {checklist.complete
              ? `✓ Profile complete (${checklist.percent}%) — can quote once approved`
              : `Profile incomplete (${checklist.percent}%) — ${checklist.doneCount}/${checklist.total} steps`}
          </h2>
          <div className="flex items-center gap-2">
            {!checklist.complete && <RemindButton carrierId={carrier.id} />}
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/80">
          <div
            className={`h-full rounded-full ${checklist.complete ? 'bg-teal-600' : 'bg-amber-500'}`}
            style={{ width: `${checklist.percent}%` }}
          />
        </div>
        {!checklist.complete && (
          <ul className="mt-3 space-y-1.5 text-sm text-amber-950">
            {checklist.missing.map((m) => (
              <li key={m.key} className="rounded-lg bg-white/70 px-3 py-2">
                <span className="font-semibold">{m.label}</span>
                {m.hint && (
                  <span className="block text-xs text-amber-800/90 mt-0.5">
                    {m.hint}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Photos section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">
          Photos {photos.length > 0 && <span className="text-sm font-normal text-gray-400 ml-1">({photos.length})</span>}
        </h2>
        {photos.length === 0 ? (
          <p className="text-sm text-gray-400">No photos uploaded.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {photos.map((url, index) => (
              <a
                key={index}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="block aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200 hover:border-blue-400 transition-colors"
              >
                <img
                  src={url}
                  alt={`Carrier photo ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Documents section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Documents</h2>
        {!documents?.length ? (
          <p className="text-sm text-gray-400">No documents uploaded.</p>
        ) : (
          <div className="space-y-3">
            <PaginatedItems resetKey="docs">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between border border-gray-100 rounded-lg p-4"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800 capitalize">
                      {doc.document_type?.replace(/_/g, ' ')}
                    </p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <a
                        href={privateFileUrl(doc.file_key) ?? doc.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        View file →
                      </a>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          doc.status === 'approved'
                            ? 'bg-green-100 text-green-700'
                            : doc.status === 'disapproved'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {doc.status}
                      </span>
                      {doc.reviewed_at && (
                        <span className="text-xs text-gray-400">
                          Reviewed:{' '}
                          {new Date(doc.reviewed_at).toLocaleDateString('en-NZ')}
                        </span>
                      )}
                    </div>
                  </div>
                  {doc.status === 'pending' && (
                    <ReviewButton
                      type="document"
                      id={doc.id}
                      carrierId={carrier.id}
                    />
                  )}
                </div>
              ))}
            </PaginatedItems>
          </div>
        )}
      </div>

      {/* Insurance section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Insurance</h2>
        {!insurance?.length ? (
          <p className="text-sm text-gray-400">
            No insurance policies uploaded.
          </p>
        ) : (
          <div className="space-y-3">
            <PaginatedItems resetKey="insurance">
              {insurance.map((ins) => (
                <div
                  key={ins.id}
                  className="flex items-center justify-between border border-gray-100 rounded-lg p-4"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {ins.provider_name}
                    </p>
                    <div className="flex items-center gap-3 mt-0.5">
                      {ins.coverage_amount != null && ins.coverage_amount !== '' && (
                        <span className="text-xs text-gray-500">
                          ${Number(ins.coverage_amount).toLocaleString('en-NZ')}{' '}
                          coverage
                        </span>
                      )}
                      {(ins.goods_and_transit_provider ||
                        (ins.goods_and_transit_amount != null &&
                          ins.goods_and_transit_amount !== '')) && (
                        <span className="text-xs text-gray-500">
                          {[
                            ins.goods_and_transit_provider,
                            ins.goods_and_transit_amount != null &&
                            ins.goods_and_transit_amount !== ''
                              ? `$${Number(ins.goods_and_transit_amount).toLocaleString('en-NZ')}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}{' '}
                          Goods &amp; Transit
                        </span>
                      )}
                      {(ins.proof_key || ins.proof_url) && (
                        <a
                          href={privateFileUrl(ins.proof_key) ?? ins.proof_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline"
                        >
                          View proof →
                        </a>
                      )}
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          ins.status === 'approved'
                            ? 'bg-green-100 text-green-700'
                            : ins.status === 'disapproved'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {ins.status}
                      </span>
                      {ins.reviewed_at && (
                        <span className="text-xs text-gray-400">
                          Reviewed:{' '}
                          {new Date(ins.reviewed_at).toLocaleDateString('en-NZ')}
                        </span>
                      )}
                    </div>
                  </div>
                  {ins.status === 'pending' && (
                    <ReviewButton
                      type="insurance"
                      id={ins.id}
                      carrierId={carrier.id}
                    />
                  )}
                </div>
              ))}
            </PaginatedItems>
          </div>
        )}
      </div>
    </div>
  )
}
