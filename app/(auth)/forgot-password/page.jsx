'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import {
  forgotPasswordSchema,
  otpSchema,
  resetPasswordSchema,
} from '@/lib/validations/auth'

const STEPS = ['email', 'otp', 'password']

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [banner, setBanner] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [done, setDone] = useState(false)

  const emailForm = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })
  const otpForm = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  })
  const passwordForm = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  async function sendOtp(data) {
    setBanner('')
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      emailForm.setError('root', { message: json.error || 'Could not send code' })
      return
    }
    setEmail(data.email.trim().toLowerCase())
    setStep('otp')
    setBanner(`If that email exists, we sent a 6-digit code.`)
  }

  async function verifyOtpStep(data) {
    setBanner('')
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        otp: data.otp.trim(),
        purpose: 'FORGOT_PASSWORD_OTP',
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      otpForm.setError('root', {
        message: json.error || 'Invalid or expired code. Try again.',
      })
      return
    }
    setStep('password')
    setBanner('Code verified. Set your new password.')
  }

  async function savePassword(data) {
    setBanner('')
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email,
        password: data.password,
        confirmPassword: data.confirmPassword,
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      passwordForm.setError('root', { message: json.error || 'Could not update password' })
      return
    }
    setDone(true)
    setBanner('Password updated. Redirecting to sign in…')
    setTimeout(() => {
      router.replace('/login')
      router.refresh()
    }, 1400)
  }

  async function resendOtp() {
    if (!email) return
    setBanner('')
    otpForm.clearErrors()
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      otpForm.setError('root', { message: json.error || 'Could not resend' })
      return
    }
    setBanner(`A new code was sent to ${email}.`)
  }

  const stepIndex = STEPS.indexOf(step)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Forgot password</h1>
        <p className="text-sm text-gray-500 mb-4">
          Reset with an email OTP, then choose a new password.
        </p>

        <div className="flex items-center gap-2 mb-6">
          {['Email', 'OTP', 'New password'].map((label, i) => (
            <div key={label} className="flex items-center gap-2 flex-1">
              <div
                className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                  i <= stepIndex
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-400'
                }`}
              >
                {i + 1}
              </div>
              <span
                className={`text-xs font-medium hidden sm:inline ${
                  i <= stepIndex ? 'text-gray-800' : 'text-gray-400'
                }`}
              >
                {label}
              </span>
              {i < 2 && <div className="flex-1 h-px bg-gray-200" />}
            </div>
          ))}
        </div>

        {banner && (
          <div className="mb-4 bg-blue-50 border border-blue-100 text-blue-800 text-sm rounded-lg px-4 py-3">
            {banner}
          </div>
        )}

        {step === 'email' && (
          <form
            onSubmit={emailForm.handleSubmit(sendOtp)}
            className="space-y-4"
            noValidate
          >
            {emailForm.formState.errors.root && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
                {emailForm.formState.errors.root.message}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                autoComplete="email"
                {...emailForm.register('email')}
                className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  emailForm.formState.errors.email
                    ? 'border-red-400 bg-red-50'
                    : 'border-gray-300'
                }`}
                placeholder="you@example.com"
              />
              {emailForm.formState.errors.email && (
                <p className="text-red-500 text-xs mt-1">
                  {emailForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={emailForm.formState.isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
            >
              {emailForm.formState.isSubmitting ? 'Sending…' : 'Send OTP'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form
            onSubmit={otpForm.handleSubmit(verifyOtpStep)}
            className="space-y-4"
            noValidate
          >
            {otpForm.formState.errors.root && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
                {otpForm.formState.errors.root.message}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                6-digit code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                {...otpForm.register('otp')}
                className={`w-full border rounded-lg px-4 py-2.5 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  otpForm.formState.errors.otp
                    ? 'border-red-400 bg-red-50'
                    : 'border-gray-300'
                }`}
                placeholder="000000"
              />
              {otpForm.formState.errors.otp && (
                <p className="text-red-500 text-xs mt-1">
                  {otpForm.formState.errors.otp.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={otpForm.formState.isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
            >
              {otpForm.formState.isSubmitting ? 'Verifying…' : 'Verify code'}
            </button>
            <button
              type="button"
              onClick={resendOtp}
              className="w-full text-sm text-blue-600 hover:underline"
            >
              Resend code
            </button>
          </form>
        )}

        {step === 'password' && !done && (
          <form
            onSubmit={passwordForm.handleSubmit(savePassword)}
            className="space-y-4"
            noValidate
          >
            {passwordForm.formState.errors.root && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
                {passwordForm.formState.errors.root.message}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...passwordForm.register('password')}
                  className={`w-full border rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    passwordForm.formState.errors.password
                      ? 'border-red-400 bg-red-50'
                      : 'border-gray-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {passwordForm.formState.errors.password && (
                <p className="text-red-500 text-xs mt-1">
                  {passwordForm.formState.errors.password.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                {...passwordForm.register('confirmPassword')}
                className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  passwordForm.formState.errors.confirmPassword
                    ? 'border-red-400 bg-red-50'
                    : 'border-gray-300'
                }`}
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1">
                  {passwordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={passwordForm.formState.isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
            >
              {passwordForm.formState.isSubmitting
                ? 'Saving…'
                : 'Update password'}
            </button>
          </form>
        )}

        <p className="mt-6 text-sm text-center text-gray-500">
          <Link href="/login" className="text-blue-600 hover:underline font-medium">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
