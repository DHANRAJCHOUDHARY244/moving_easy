'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Shield, UserCog, Ban, CheckCircle2 } from 'lucide-react'
import { apiDelete, apiPost, ApiError } from '@/lib/api/client'

export default function MemberActions({
  memberId,
  role,
  isAdmin,
  isSuperadmin = false,
  isActive: initialActive = true,
  canManageAdmin = false,
  canManageLifecycle = false,
  embedded = false,
}) {
  const router = useRouter()
  const [roleValue, setRoleValue] = useState(role || 'customer')
  const [adminValue, setAdminValue] = useState(!!isAdmin)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  const dialog = useRef(null)
  const [isActive, setIsActive] = useState(initialActive)

  function openConfirmation() {
    setReason('')
    dialog.current?.showModal()
  }

  async function saveRole() {
    setLoading(true)
    try {
      const body = { role: roleValue }
      if (canManageAdmin && !isSuperadmin) {
        body.is_admin = adminValue
      }
      await apiPost(`/api/admin/members/${memberId}/role`, body)
      toast.success(
        roleValue === 'carrier' ? 'Role saved as Carrier' : 'Role saved as Customer',
      )
      router.refresh()
    } catch (e) {
      toast.error(e instanceof ApiError ? e.data?.error || e.message : 'Network error')
    }
    setLoading(false)
  }

  async function setActive(next) {
    setLoading(true)
    try {
      await apiPost(`/api/admin/members/${memberId}/status`, {
        is_active: next,
        reason: next ? undefined : reason,
      })
      setIsActive(next)
      dialog.current?.close()
      toast.success(next ? 'User activated' : 'User deactivated')
      router.refresh()
    } catch (e) {
      toast.error(e instanceof ApiError ? e.data?.error || e.message : 'Network error')
    }
    setLoading(false)
  }

  async function deleteMember() {
    setLoading(true)
    try {
      await apiDelete('/api/admin/members/' + encodeURIComponent(memberId))
      dialog.current?.close()
      toast.success('User deleted')
      router.replace('/admin/members')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not delete the account')
      if (err.status === 409 || err.status === 404) {
        dialog.current?.close()
        router.refresh()
      }
      setLoading(false)
    }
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
            className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 hover:bg-teal-500 disabled:opacity-50"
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
      {canManageLifecycle && (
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

          <div className="flex flex-wrap gap-2">
            {!isActive && (
              <button
                type="button"
                onClick={() => setActive(true)}
                disabled={loading}
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-900 disabled:opacity-50"
              >
                Activate account
              </button>
            )}
            <button
              type="button"
              onClick={openConfirmation}
              disabled={loading}
              className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isActive ? 'Deactivate account' : 'Delete account'}
            </button>
          </div>

          <dialog
            ref={dialog}
            aria-labelledby="member-lifecycle-title"
            onCancel={(event) => { if (loading) event.preventDefault() }}
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-zinc-200 p-5 shadow-xl backdrop:bg-black/50"
          >
            <h4 id="member-lifecycle-title" className="text-lg font-bold text-zinc-900">
              {isActive ? 'Deactivate this account?' : 'Delete this account?'}
            </h4>
            <p className="mt-2 text-sm text-zinc-600">
              {isActive
                ? 'The user will be signed out. Once the account is deactivated, you can delete it.'
                : 'The user will lose access and the account will be removed from Members. Booking and payment records are retained.'}
            </p>
            {isActive && (
              <label className="mt-4 block text-xs font-semibold text-zinc-600">
                Deactivation reason (optional)
                <input
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm"
                  disabled={loading}
                />
              </label>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => dialog.current?.close()} disabled={loading}
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
                Cancel
              </button>
              <button type="button" onClick={isActive ? () => setActive(false) : deleteMember} disabled={loading}
                className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {loading ? 'Saving?' : isActive ? 'Deactivate account' : 'Delete account'}
              </button>
            </div>
          </dialog>
        </div>
      )}
    </div>
  )
}
