import { supabaseAdmin } from '@/lib/db'
import { buildChecklist } from '@/lib/carrier-checklist'

export { buildChecklist } from '@/lib/carrier-checklist'

// Checklists for many carriers in 4 queries (used for emails and admin lists).
export async function loadChecklists(carrierIds) {
  if (!carrierIds.length) return {}
  const [
    { data: carriers },
    { data: profiles },
    { data: docs },
    { data: policies },
    { data: phones },
  ] = await Promise.all([
    supabaseAdmin
      .from('carrier_profiles')
      .select(
        'id, profile_description, phone, photos, public_name, legal_company_name, is_individual_carrier, city, payment_methods, service_cities',
      )
      .in('id', carrierIds),
    supabaseAdmin
      .from('profiles')
      .select('id, first_name, last_name')
      .in('id', carrierIds),
    supabaseAdmin
      .from('carrier_documents')
      .select('carrier_id, document_type, status')
      .in('carrier_id', carrierIds),
    supabaseAdmin
      .from('carrier_insurance')
      .select('carrier_id, status')
      .in('carrier_id', carrierIds),
    supabaseAdmin
      .from('carrier_telephones')
      .select('carrier_id')
      .in('carrier_id', carrierIds),
  ])

  const profileById = Object.fromEntries(
    (profiles ?? []).map((p) => [p.id, p]),
  )
  const by = (rows, id) => (rows ?? []).filter((r) => r.carrier_id === id)
  return Object.fromEntries(
    (carriers ?? []).map((c) => [
      c.id,
      buildChecklist({
        carrier: c,
        profile: profileById[c.id] || null,
        documents: by(docs, c.id),
        insurance: by(policies, c.id),
        telephones: by(phones, c.id),
      }),
    ]),
  )
}

export async function loadChecklist(carrierId) {
  return (await loadChecklists([carrierId]))[carrierId] ?? buildChecklist({})
}
