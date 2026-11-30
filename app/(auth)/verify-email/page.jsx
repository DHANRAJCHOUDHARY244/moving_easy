'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { otpSchema } from '@/lib/validations/auth'

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailForm />
    </Suspense>
  )
}

function VerifyEmailForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = (searchParams.get('email') || '').trim().toLowerCase()
  const carrier = searchParams.get('carrier') === '1'
  const [banner, setBanner] = useState('')
  const [resending, setResending] = useState(false)

  const form = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  })

  useEffect(() => {
    if (!email) return
    setBanner(`Enter the 6-digit code sent to ${email}.`)
  }, [email])

  async function onVerify(data) {
    setBanner('')
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email,
        otp: data.otp.trim(),
        purpose: 'VERIFY_OTP',
        bootstrapCarrier: carrier,
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      form.setError('root', { message: json.error || 'Invalid code' })
      return
    }

    if (carrier || json.bootstrapCarrier) {
      // Ensure carrier profile exists (API may have done this)
      await fetch('/api/carriers/bootstrap', {
        method: 'POST',
        credentials: 'include',
      }).catch(() => {})
    }

    router.replace(json.home || (carrier ? '/dashboard/carrier/settings' : '/dashboard'))
    router.refresh()
  }

  async function resend() {
    if (!email) return
    setResending(true)
    setBanner('')
    form.clearErrors()
    const res = await fetch('/api/auth/resend-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const json = await res.json().catch(() => ({}))
    setResending(false)
    if (!res.ok) {
      form.setError('root', { message: json.error || 'Could not resend' })
      return
    }
    setBanner(`A new code was sent to ${email}.`)
  }

  if (!email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8 text-center">
          <h1 className="text-xl font-bold mb-2">Verify your email</h1>
          <p className="text-sm text-gray-500 mb-4">
            Missing email. Sign in or register first.
          </p>
          <Link href="/login" className="text-blue-600 text-sm font-medium">
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Verify your email</h1>
        <p className="text-sm text-gray-500 mb-6">
          We sent a 6-digit code to <span className="font-medium text-gray-800">{email}</span>
        </p>

        {banner && (
          <div className="mb-4 bg-blue-50 border border-blue-100 text-blue-800 text-sm rounded-lg px-4 py-3">
            {banner}
          </div>
        )}

        {form.formState.errors.root && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
            {form.formState.errors.root.message}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onVerify)} className="space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Verification code
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              {...form.register('otp')}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="000000"
            />
            {form.formState.errors.otp && (
              <p className="text-red-500 text-xs mt-1">
                {form.formState.errors.otp.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={form.formState.isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm disabled:opacity-50"
          >
            {form.formState.isSubmitting ? 'Verifying…' : 'Verify email'}
          </button>
        </form>

        <button
          type="button"
          onClick={resend}
          disabled={resending}
          className="mt-4 w-full text-sm text-blue-600 hover:underline disabled:opacity-50"
        >
          {resending ? 'Sending…' : 'Resend code'}
        </button>

        <p className="mt-6 text-center text-sm text-gray-500">
          <Link href="/login" className="text-blue-600 font-medium hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
