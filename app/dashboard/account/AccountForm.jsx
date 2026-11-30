'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CheckCircle2, Circle, ChevronRight } from 'lucide-react'
import ProfileCompletionAvatar from '@/components/ProfileCompletionAvatar'
import { buildProfileCompletion } from '@/lib/profile-completion'
import { TIMEZONE_OPTIONS } from '@/dashboard/carrier/settings/schemas'

export default function AccountForm({
  user,
  profile,
  carrierProfile,
  isAdmin = false,
}) {
  const router = useRouter()
  const [firstName, setFirstName] = useState(profile?.first_name || '')
  const [lastName, setLastName] = useState(profile?.last_name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [dateOfBirth, setDateOfBirth] = useState(profile?.date_of_birth || '')
  const [timezone, setTimezone] = useState(
    profile?.timezone || 'Pacific/Auckland',
  )
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || null)
  const [saving, setSaving] = useState(false)

  const liveProfile = useMemo(
    () => ({
      ...profile,
      first_name: firstName,
      last_name: lastName,
      phone,
      date_of_birth: dateOfBirth,
      timezone,
      avatar_url: avatarUrl,
      email_verified_at: profile?.email_verified_at,
    }),
    [profile, firstName, lastName, phone, dateOfBirth, timezone, avatarUrl],
  )

  const completion = useMemo(
    () => buildProfileCompletion(liveProfile),
    [liveProfile],
  )

  const displayName =
    [firstName, lastName].filter(Boolean).join(' ') ||
    carrierProfile?.public_name ||
    'Your account'

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-NZ', {
        year: 'numeric',
        month: 'long',
      })
    : '—'

  const roleLabel = isAdmin
    ? 'admin'
    : profile?.role || 'customer'

  async function handleSave() {
    setSaving(true)
    try {
      const res = await fetch('/api/profile/update', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          phone,
          date_of_birth: dateOfBirth,
          timezone,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Failed to save')
      } else {
        toast.success('Profile saved')
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    }
    setSaving(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        <ProfileCompletionAvatar
          src={avatarUrl}
          name={displayName}
          percent={completion.percent}
          size={104}
          editable
          onUploaded={(url) => {
            setAvatarUrl(url)
            router.refresh()
          }}
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-black text-zinc-900 truncate">
            {displayName}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full capitalize bg-zinc-100 text-zinc-700">
              {roleLabel}
            </span>
            {isAdmin && (
              <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-700">
                staff
              </span>
            )}
            <span className="text-xs font-semibold text-zinc-500">
              {completion.percent}% complete
            </span>
          </div>
          <p className="text-sm text-zinc-500 mt-2">
            {user?.email || profile?.email || '—'} · Member since {memberSince}
          </p>
        </div>
      </div>

      {!completion.complete && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-zinc-900">
              Finish your profile
            </h2>
            <span className="text-xs font-semibold text-amber-800">
              {completion.doneCount}/{completion.total}
            </span>
          </div>
          <ul className="space-y-2">
            {completion.items.map((item) =>
              item.done ? (
                <li
                  key={item.key}
                  className="flex items-center gap-2 text-sm text-zinc-400"
                >
                  <CheckCircle2 size={15} className="text-teal-600 shrink-0" />
                  <span className="line-through">{item.label}</span>
                </li>
              ) : (
                <li
                  key={item.key}
                  className="flex items-start gap-2 rounded-lg bg-white px-3 py-2.5 ring-1 ring-amber-200 text-sm"
                >
                  <Circle size={15} className="mt-0.5 text-amber-500 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold text-zinc-900 block">
                      {item.label}
                    </span>
                    {item.hint && (
                      <span className="text-xs text-zinc-500 block mt-0.5">
                        {item.hint}
                      </span>
                    )}
                  </span>
                </li>
              ),
            )}
          </ul>
        </section>
      )}

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6 space-y-5">
        <h2 className="text-lg font-bold text-zinc-900">Personal details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">
              First name
            </label>
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">
              Last name
            </label>
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">
            Phone
          </label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            placeholder="+64…"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">
              Date of birth
            </label>
            <input
              type="date"
              value={dateOfBirth || ''}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">
              Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            >
              {TIMEZONE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white hover:bg-black transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      {isAdmin && (
        <div className="rounded-2xl border border-purple-200 bg-purple-50 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-purple-950">Staff access</h2>
          <p className="mt-1 text-sm text-purple-900">
            You can manage the platform from the admin CMS.
          </p>
          <Link
            href="/admin"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-purple-800 hover:underline"
          >
            Open admin panel <ChevronRight size={14} />
          </Link>
        </div>
      )}

      {carrierProfile && (
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-zinc-900">Carrier profile</h2>
              <p className="text-sm text-zinc-500 mt-1">
                Business details, documents, and fleet photos live in carrier
                settings.
              </p>
            </div>
            <Link
              href="/dashboard/carrier/settings"
              className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline shrink-0"
            >
              Open settings <ChevronRight size={14} />
            </Link>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-zinc-500">Public name</span>
              <span className="font-medium text-zinc-800 text-right">
                {carrierProfile.public_name || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-zinc-500">Status</span>
              <span
                className={`font-semibold capitalize ${
                  carrierProfile.application_status === 'active'
                    ? 'text-green-600'
                    : carrierProfile.application_status === 'pending'
                      ? 'text-amber-600'
                      : 'text-red-600'
                }`}
              >
                {carrierProfile.application_status || 'pending'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-zinc-500">City</span>
              <span className="font-medium text-zinc-800">
                {carrierProfile.city || '—'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
