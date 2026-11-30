// Pure checklist helpers — safe for client components (no Supabase admin).

const ID_TYPES = ['identity', 'driving_license']
const MIN_DESCRIPTION = 30
const SETTINGS = '/dashboard/carrier/settings'

export function buildChecklist({
  carrier,
  profile = null,
  documents = [],
  insurance = [],
  telephones = [],
}) {
  const live = (rows) => rows.filter((r) => r.status !== 'disapproved')
  const paymentMethods = Array.isArray(carrier?.payment_methods)
    ? carrier.payment_methods
    : []
  const cities = Array.isArray(carrier?.service_cities)
    ? carrier.service_cities
    : []

  const items = [
    {
      key: 'identity',
      label: 'Confirm your account name',
      hint: 'Your first name from registration should appear on Identity.',
      done: Boolean(profile?.first_name?.trim()),
      href: `${SETTINGS}?tab=identity`,
      tab: 'identity',
    },
    {
      key: 'public_name',
      label: 'Set your public business name',
      hint: 'This is how you appear on quotes and your public page.',
      done: Boolean((carrier?.public_name ?? '').trim()),
      href: `${SETTINGS}?tab=profile`,
      tab: 'profile',
    },
    {
      key: 'description',
      label: 'Write a short business description',
      hint: `At least ${MIN_DESCRIPTION} characters about your service.`,
      done: (carrier?.profile_description ?? '').trim().length >= MIN_DESCRIPTION,
      href: `${SETTINGS}?tab=profile`,
      tab: 'profile',
    },
    {
      key: 'phone',
      label: 'Add a phone number',
      hint: 'Customers and admins need a way to reach you.',
      done: telephones.length > 0 || Boolean(carrier?.phone),
      href: `${SETTINGS}?tab=telephone`,
      tab: 'telephone',
    },
    {
      key: 'company',
      label: 'Add company or trading details',
      hint: 'Company name or mark yourself as an individual carrier.',
      done: Boolean(
        (carrier?.legal_company_name ?? '').trim() ||
          carrier?.is_individual_carrier === true,
      ),
      href: `${SETTINGS}?tab=company`,
      tab: 'company',
    },
    {
      key: 'location',
      label: 'Set your base city / location',
      hint: 'Helps match you with nearby jobs.',
      done: Boolean((carrier?.city ?? '').trim()) || cities.length > 0,
      href: `${SETTINGS}?tab=location`,
      tab: 'location',
    },
    {
      key: 'payments',
      label: 'Choose payment methods you accept',
      hint: 'Cash, card, bank transfer — set this on your Profile tab.',
      done: paymentMethods.length > 0,
      href: `${SETTINGS}?tab=profile`,
      tab: 'profile',
    },
    {
      key: 'photo',
      label: 'Upload a profile photo of your truck or team',
      hint: 'First photo becomes your avatar. Tap the camera on your avatar to upload.',
      done: (carrier?.photos ?? []).length > 0,
      href: `${SETTINGS}?tab=photos`,
      tab: 'photos',
    },
    {
      key: 'id',
      label: 'Upload ID (driving licence or passport)',
      hint: 'Required for admin verification.',
      done: live(documents).some((d) => ID_TYPES.includes(d.document_type)),
      href: `${SETTINGS}?tab=verification`,
      tab: 'verification',
    },
    {
      key: 'insurance',
      label: 'Add your insurance policy',
      hint: 'Upload a current policy document.',
      done: live(insurance).length > 0,
      href: `${SETTINGS}?tab=insurance`,
      tab: 'insurance',
    },
  ]
  const missing = items.filter((i) => !i.done)
  const doneCount = items.length - missing.length
  const percent = Math.round((doneCount / items.length) * 100)
  return {
    items,
    missing,
    complete: missing.length === 0,
    doneCount,
    total: items.length,
    percent,
  }
}
