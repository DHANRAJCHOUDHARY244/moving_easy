'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function AddMemberButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    email: '',
    first_name: '',
    last_name: '',
    role: 'customer',
    is_admin: false,
  })
  const [createdTemp, setCreatedTemp] = useState(null)

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    setCreatedTemp(null)
    try {
      const res = await fetch('/api/admin/members/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to create user')
        setLoading(false)
        return
      }
      toast.success('User created — invite email sent')
      setCreatedTemp(data.tempPassword)
      setLoading(false)
      router.refresh()
    } catch {
      toast.error('Network error')
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-sm font-semibold bg-zinc-900 text-white px-3 py-2 rounded-lg hover:bg-black"
      >
        Add user
      </button>
    )
  }

  return (
    <div className="w-full max-w-lg border border-zinc-200 rounded-xl p-4 bg-white shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-sm">Add user</h2>
        <button
          type="button"
          className="text-xs text-gray-500"
          onClick={() => {
            setOpen(false)
            setCreatedTemp(null)
          }}
        >
          Close
        </button>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <input
          required
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className="w-full border rounded-lg px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="First name"
            value={form.first_name}
            onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm"
          />
          <input
            placeholder="Last name"
            value={form.last_name}
            onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <select
          value={form.role}
          onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
          className="w-full border rounded-lg px-3 py-2 text-sm"
        >
          <option value="customer">Customer</option>
          <option value="carrier">Carrier</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={form.is_admin}
            onChange={(e) => setForm((f) => ({ ...f, is_admin: e.target.checked }))}
          />
          Staff admin access
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white text-sm font-semibold py-2 rounded-lg disabled:opacity-50"
        >
          {loading ? 'Creating…' : 'Create & email temp password'}
        </button>
      </form>
      {createdTemp && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          Temp password (also emailed): <code className="font-mono">{createdTemp}</code>
        </p>
      )}
    </div>
  )
}
