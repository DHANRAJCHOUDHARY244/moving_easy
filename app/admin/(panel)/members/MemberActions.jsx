'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Shield, UserCog, Ban, CheckCircle2 } from 'lucide-react'

export default function MemberActions({
  memberId,
  role,
  isAdmin,
  isSuperadmin = false,
  isActive = true,
  canManageAdmin = false,
  embedded = false,
}) {
  const router = useRouter()
  const [roleValue, setRoleValue] = useState(role || 'customer')
  const [adminValue, setAdminValue] = useState(!!isAdmin)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setRoleValue(role || 'customer')
    setAdminValue(!!isAdmin)
  }, [role, isAdmin])

  async function saveRole() {
    setLoading(true)
    try {
      const body = { role: roleValue }
      if (canManageAdmin && !isSuperadmin) {
        body.is_admin = adminValue
      }
      const res = await fetch(`/api/admin/members/${memberId}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) toast.error(data.error || 'Failed to update role')
      else {
        toast.success(
          roleValue === 'carrier'
            ? 'Role saved as Carrier'
            : 'Role saved as Customer',
        )
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    }
    setLoading(false)
  }

  async function setActive(next) {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/members/${memberId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_active: next,
          reason: next ? undefined : reason,
        }),
      })
      const data = await res.json()
      if (!res.ok) toast.error(data.error || 'Failed')
      else {
        toast.success(next ? 'User activated' : 'User deactivated')
        router.refresh()
      }
    } catch {
      toast.error('Network error')
    }
    setLoading(false)
  }

  const dirty =
    roleValue !== (role || 'customer') ||
    (canManageAdmin && !isSuperadmin && adminValue !== !!isAdmin)

  const shellClass = embedded
    ? 'space-y-5'
    : 'border rounded-xl p-4 space-y-5 bg-white'

  return (
    <div className={shellClass}>
      {/* Role */}
      <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-3">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-zinc-200 text-zinc-700">
            <UserCog size={16} />
          </span>
          <div>
            <h4 className="text-sm font-bold text-zinc-900">Account role</h4>
            <p className="text-xs text-zinc-500 mt-0.5">
              Customer uses the booking portal. Carrier unlocks mover tools and
              requires an application review.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">
          <label className="block text-xs font-semibold text-zinc-600">
            Role
            <select
              value={roleValue}
              onChange={(e) => setRoleValue(e.target.value)}
              className="mt-1.5 w-full border border-zinc-200 bg-white rounded-lg px-3 py-2.5 text-sm"
              disabled={isSuperadmin || loading}
            >
              <option value="customer">Customer</option>
              <option value="carrier">Carrier</option>
            </select>
          </label>
          <button
            onClick={saveRole}
            disabled={loading || !dirty || isSuperadmin}
            className="text-sm font-semibold bg-zinc-900 text-white px-4 py-2.5 rounded-lg disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Save changes'}
          </button>
        </div>

        {roleValue === 'carrier' && role !== 'carrier' && !isSuperadmin && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Saving as Carrier creates a pending carrier profile if one does not
            exist. Complete checklist before approval.
          </p>
        )}
      </div>

      {/* Privileges */}
      <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-3">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-zinc-200 text-zinc-700">
            <Shield size={16} />
          </span>
          <div>
            <h4 className="text-sm font-bold text-zinc-900">Staff privileges</h4>
            <p className="text-xs text-zinc-500 mt-0.5">
              Admin access opens the CMS. Only the platform owner can change
              this.
            </p>
          </div>
        </div>

        {isSuperadmin ? (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            This account is the platform owner (superadmin). Privileges cannot
            be changed here.
          </p>
        ) : canManageAdmin ? (
          <label className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-3 text-sm">
            <input
              type="checkbox"
              checked={adminValue}
              disabled={loading}
              onChange={(e) => setAdminValue(e.target.checked)}
              className="h-4 w-4"
            />
            <span>
              <span className="font-semibold text-zinc-900">Admin access</span>
              <span className="block text-xs text-zinc-500">
                Can manage members, carriers, jobs, and payments.
              </span>
            </span>
          </label>
        ) : (
          <p className="text-xs text-zinc-500 rounded-lg border border-zinc-200 bg-white px-3 py-2">
            Current admin flag:{' '}
            <strong>{isAdmin ? 'enabled' : 'disabled'}</strong>. Ask a
            superadmin to change staff privileges.
          </p>
        )}
      </div>

      {/* Lifecycle */}
      {!isSuperadmin && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-3">
          <div className="flex items-start gap-2">
            <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-zinc-200 text-zinc-700">
              {isActive ? <Ban size={16} /> : <CheckCircle2 size={16} />}
            </span>
            <div>
              <h4 className="text-sm font-bold text-zinc-900">Account status</h4>
              <p className="text-xs text-zinc-500 mt-0.5">
                Deactivating signs the user out everywhere and blocks login.
              </p>
            </div>
          </div>

          {isActive ? (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-600">
                Deactivation reason
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional note for audit trail"
                  className="mt-1.5 w-full border border-zinc-200 bg-white rounded-lg px-3 py-2.5 text-sm"
                />
              </label>
              <button
                onClick={() => setActive(false)}
                disabled={loading}
                className="text-sm font-semibold bg-red-600 text-white px-4 py-2.5 rounded-lg disabled:opacity-50"
              >
                Deactivate account
              </button>
            </div>
          ) : (
            <button
              onClick={() => setActive(true)}
              disabled={loading}
              className="text-sm font-semibold bg-green-600 text-white px-4 py-2.5 rounded-lg disabled:opacity-50"
            >
              Activate account
            </button>
          )}
        </div>
      )}
    </div>
  )
}
