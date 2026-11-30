'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  User,
  Building2,
  Phone,
  Briefcase,
  MapPin,
  Bell,
  Shield,
  Umbrella,
  Image,
  AlertCircle,
} from 'lucide-react'
import ProfileCompletionAvatar from '@/components/ProfileCompletionAvatar'
import ProfileChecklist from '@/components/ProfileChecklist'
import { buildChecklist } from '@/lib/carrier-checklist'
import IdentityTab from './tabs/IdentityTab'
import ProfileTab from './tabs/ProfileTab'
import TelephoneTab from './tabs/TelephoneTab'
import CompanyTab from './tabs/CompanyTab'
import LocationTab from './tabs/LocationTab'
import NotificationsTab from './tabs/NotificationsTab'
import VerificationTab from './tabs/VerificationTab'
import InsuranceTab from './tabs/InsuranceTab'
import PhotosTab from './tabs/PhotosTab'

const TABS = [
  { id: 'identity', label: 'Identity', icon: User },
  { id: 'profile', label: 'Profile', icon: Building2 },
  { id: 'telephone', label: 'Telephone', icon: Phone },
  { id: 'company', label: 'Company', icon: Briefcase },
  { id: 'location', label: 'Location', icon: MapPin },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'verification', label: 'Verification', icon: Shield },
  { id: 'insurance', label: 'Insurance', icon: Umbrella },
  { id: 'photos', label: 'Photos', icon: Image },
]

export default function SettingsTabs({
  initialTab,
  carrier,
  profile,
  userEmail,
  telephones: initialTelephones,
  documents: initialDocuments,
  insurance: initialInsurance,
  notifications: initialNotifications,
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'identity',
  )
  const [avatarUrl, setAvatarUrl] = useState(
    profile?.avatar_url || carrier?.photos?.[0] || null,
  )

  useEffect(() => {
    if (TABS.some((t) => t.id === initialTab)) setActiveTab(initialTab)
  }, [initialTab])

  const checklist = useMemo(
    () =>
      buildChecklist({
        carrier: {
          ...carrier,
          photos: avatarUrl
            ? [avatarUrl, ...(carrier?.photos || []).filter((p) => p !== avatarUrl)]
            : carrier?.photos,
        },
        profile,
        documents: initialDocuments,
        insurance: initialInsurance,
        telephones: initialTelephones,
      }),
    [
      carrier,
      profile,
      initialDocuments,
      initialInsurance,
      initialTelephones,
      avatarUrl,
    ],
  )

  const missingByTab = useMemo(() => {
    const map = {}
    for (const item of checklist.missing) {
      if (!item.tab) continue
      map[item.tab] = (map[item.tab] || 0) + 1
    }
    return map
  }, [checklist.missing])

  function goTab(id) {
    setActiveTab(id)
    router.replace(`/dashboard/carrier/settings?tab=${id}`, { scroll: false })
  }

  const tabMissing = missingByTab[activeTab] || 0
  const displayName =
    carrier?.public_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
    'Carrier'

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-5xl px-3 sm:px-4 pt-6">
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
          <ProfileCompletionAvatar
            src={avatarUrl}
            name={displayName}
            percent={checklist.percent}
            size={104}
            editable
            onUploaded={(url) => {
              setAvatarUrl(url)
              router.refresh()
            }}
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-black text-zinc-900 truncate">
              {displayName}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Profile completion{' '}
              <strong className="text-zinc-800">{checklist.percent}%</strong>
              {' · '}
              {checklist.doneCount}/{checklist.total} steps
            </p>
            {!checklist.complete ? (
              <p className="mt-2 text-sm text-amber-800">
                Use the tabs below to finish each section. Amber badges show
                what still needs filling.
              </p>
            ) : (
              <p className="mt-2 text-sm text-teal-800">
                Everything required is filled. Admins can approve your
                application.
              </p>
            )}
          </div>
        </div>

        {/* Checklist accordion — desktop only; mobile uses settings tabs */}
        <div className="hidden md:block">
          <ProfileChecklist
            checklist={checklist}
            onSelectTab={goTab}
            defaultOpen={!checklist.complete}
            intro="Each missing item opens its settings tab. Complete all steps for admin approval."
          />
        </div>
      </div>

      {/* Mobile: horizontal scroll tabs (not accordion) */}
      <div className="md:hidden sticky top-24 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
        <div className="flex gap-1 overflow-x-auto px-3 py-2 scrollbar-hide">
          {TABS.map(({ id, label, icon: Icon }) => {
            const miss = missingByTab[id] || 0
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => goTab(id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold transition-colors min-h-10 ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                <Icon size={14} />
                {label}
                {miss > 0 && (
                  <span
                    className={`min-w-4 h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${
                      active
                        ? 'bg-amber-400 text-amber-950'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {miss}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-3 sm:px-4 pb-8 pt-4 md:flex-row md:gap-6 md:pt-0">
        <nav className="hidden md:block w-56 shrink-0">
          <div className="sticky top-24 space-y-0.5">
            {TABS.map(({ id, label, icon: Icon }) => {
              const miss = missingByTab[id] || 0
              return (
                <button
                  key={id}
                  onClick={() => goTab(id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                    activeTab === id
                      ? 'bg-gray-900 text-white'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon size={16} />
                  <span className="flex-1">{label}</span>
                  {miss > 0 && (
                    <span
                      className={`min-w-5 h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                        activeTab === id
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {miss}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </nav>

        <div className="w-full min-w-0 flex-1">
          {tabMissing > 0 && (
            <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" />
              <p>
                This section still needs{' '}
                <strong>
                  {tabMissing} item{tabMissing > 1 ? 's' : ''}
                </strong>
                . Fill the highlighted fields
                <span className="hidden md:inline">
                  , then check the list above
                </span>
                .
              </p>
            </div>
          )}

          {activeTab === 'identity' && (
            <IdentityTab
              profile={profile}
              carrier={carrier}
              userEmail={userEmail}
            />
          )}
          {activeTab === 'profile' && <ProfileTab carrier={carrier} />}
          {activeTab === 'telephone' && (
            <TelephoneTab
              carrierId={carrier?.id}
              telephones={initialTelephones}
            />
          )}
          {activeTab === 'company' && <CompanyTab carrier={carrier} />}
          {activeTab === 'location' && <LocationTab carrier={carrier} />}
          {activeTab === 'notifications' && (
            <NotificationsTab
              carrierId={carrier?.id}
              notifications={initialNotifications}
            />
          )}
          {activeTab === 'verification' && (
            <VerificationTab
              carrierId={carrier?.id}
              documents={initialDocuments}
            />
          )}
          {activeTab === 'insurance' && (
            <InsuranceTab
              carrierId={carrier?.id}
              insurance={initialInsurance}
            />
          )}
          {activeTab === 'photos' && (
            <PhotosTab
              carrierId={carrier?.id}
              photos={carrier?.photos ?? []}
              onPhotosChange={(photos) => {
                setAvatarUrl(photos?.[0] || null)
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
