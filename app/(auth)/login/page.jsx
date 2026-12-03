'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema, otpSchema } from '../../lib/validations/auth'
import { refreshSession } from '@/lib/auth-client'
import { apiPost, ApiError } from '@/lib/api/client'

const REFRESH_ONCE_KEY = 'me_refresh_attempted'

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [showPassword, setShowPassword] = useState(false)
  const needsVerify = searchParams.get('verify') === '1'
  const verifyEmail = (searchParams.get('email') || '').trim().toLowerCase()
  const carrierPending = searchParams.get('carrier') === '1'
  const [verifyError, setVerifyError] = useState('')
  const [verifying, setVerifying] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    setFocus,
    setValue,
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: verifyEmail,
      password: '',
      rememberMe: true,
    },
  })

  const otpForm = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  })

  const refreshAttempted = useRef(false)

  // Clear one-shot guard when showing a normal login form
  useEffect(() => {
    if (searchParams.get('refresh') === '1') return
    try {
      sessionStorage.removeItem(REFRESH_ONCE_KEY)
    } catch {
      /* ignore */
    }
  }, [searchParams])

  useEffect(() => {
    if (searchParams.get('refresh') !== '1') return
    if (refreshAttempted.current) return
    refreshAttempted.current = true

    const redirect = safeRedirect(
      searchParams.get('redirect'),
      '/dashboard',
    )

    // Strip refresh=1 immediately so a bounce cannot re-enter this effect forever
    const params = new URLSearchParams(searchParams.toString())
    params.delete('refresh')
    const cleanLogin = params.toString() ? `/login?${params}` : '/login'
    router.replace(cleanLogin)

    // One-shot across full reloads: if we already refreshed and middleware
    // bounced us back, stop (do not leave the key until a clean login view).
    try {
      if (sessionStorage.getItem(REFRESH_ONCE_KEY) === '1') {
        setError('root', {
          message: 'Session expired. Please sign in again.',
        })
        return
      }
      sessionStorage.setItem(REFRESH_ONCE_KEY, '1')
    } catch {
      /* private mode */
    }

    let cancelled = false
    refreshSession()
      .then(() => {
        if (cancelled) return
        // Keep REFRESH_ONCE_KEY until we land on a non-refresh login —
        // breaks middleware → login?refresh=1 → refresh → bounce loops.
        window.location.assign(redirect)
      })
      .catch(() => {
        if (cancelled) return
        try {
          sessionStorage.removeItem(REFRESH_ONCE_KEY)
        } catch {
          /* ignore */
        }
        setError('root', {
          message: 'Session expired. Please sign in again.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [searchParams, router, setError])

  useEffect(() => {
    if (verifyEmail) return
    try {
      const saved = localStorage.getItem('me_remember_email')
      if (saved) setValue('email', saved)
    } catch {
      /* private mode */
    }
  }, [verifyEmail, setValue])

  function safeRedirect(requested, fallback) {
    if (!requested?.startsWith('/')) return fallback
    try {
      const target = new URL(requested, window.location.origin)
      if (target.origin !== window.location.origin) return fallback
      const section = target.pathname.split('/')[1]
      if (section !== 'admin' && section !== 'dashboard') return fallback
      return target.href
    } catch {
      return fallback
    }
  }

  async function onSubmit(data) {
    const rememberMe = data.rememberMe !== false
    try {
      if (rememberMe) {
        localStorage.setItem('me_remember_email', data.email.trim().toLowerCase())
      } else {
        localStorage.removeItem('me_remember_email')
      }
    } catch {
      /* private mode */
    }

    let json
    try {
      json = await apiPost('/api/auth/login', {
        email: data.email,
        password: data.password,
        rememberMe,
      })
    } catch (e) {
      const err = e instanceof ApiError ? e.data : {}
      if (err.code === 'EMAIL_NOT_VERIFIED' && err.redirect) {
        router.replace(err.redirect)
        return
      }
      const msg = err.error || e.message || 'Invalid email or password'
      setError('email', { message: msg })
      setError('password', { message: msg })
      setFocus('email')
      return
    }

    const home = json.home || '/dashboard'
    const requested = searchParams.get('redirect')
    let dest = home
    if (requested) {
      if (home === '/admin' && requested.startsWith('/admin')) {
        dest = safeRedirect(requested, home)
      } else if (
        home === '/dashboard/carrier' &&
        requested.startsWith('/dashboard/carrier')
      ) {
        dest = safeRedirect(requested, home)
      } else if (
        home === '/dashboard' &&
        requested.startsWith('/dashboard') &&
        !requested.startsWith('/dashboard/carrier')
      ) {
        dest = safeRedirect(requested, home)
      }
    }

    try {
      sessionStorage.removeItem(REFRESH_ONCE_KEY)
    } catch {
      /* ignore */
    }

    // Hard navigation so auth cookies from the login response are on the next document request.
    // Soft router.replace() was bouncing back to /login when middleware didn't see me_access yet.
    window.location.assign(dest)
  }

  async function onVerifyOtp(data) {
    setVerifyError('')
    setVerifying(true)
    try {
    let json
    try {
      json = await apiPost('/api/auth/verify-otp', {
        email: verifyEmail,
        otp: data.otp.trim(),
        purpose: 'VERIFY_OTP',
      })
    } catch (e) {
      setVerifyError(
        e instanceof ApiError ? e.data?.error || e.message : 'Invalid or expired code.',
      )
      setVerifying(false)
      return
    }

    if (carrierPending) {
      const raw = sessionStorage.getItem('pendingCarrierApp')
      if (raw) {
        try {
          await apiPost('/api/carriers/register', JSON.parse(raw))
        } catch (e) {
          sessionStorage.removeItem('pendingCarrierApp')
          setVerifyError(
            e instanceof ApiError
              ? e.data?.error || e.message
              : 'Could not submit carrier application.',
          )
          setVerifying(false)
          return
        }
        sessionStorage.removeItem('pendingCarrierApp')
        await apiPost('/api/carriers/registered', {}).catch(() => {})
      }
    }

    try {
      sessionStorage.removeItem(REFRESH_ONCE_KEY)
    } catch {
      /* ignore */
    }
    window.location.assign(json.home || '/dashboard')
    } catch {
      setVerifyError('Something went wrong. Try again.')
      setVerifying(false)
    }
  }

  if (needsVerify && verifyEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Verify your email</h1>
          <p className="text-sm text-gray-500 mb-6">
            Enter the 6-digit code we sent to <strong>{verifyEmail}</strong>.
          </p>
          {verifyError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
              {verifyError}
            </div>
          )}
          <form
            onSubmit={otpForm.handleSubmit(onVerifyOtp)}
            className="space-y-4"
            noValidate
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Verification code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                {...otpForm.register('otp')}
                className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  otpForm.formState.errors.otp
                    ? 'border-red-400 bg-red-50'
                    : 'border-gray-300'
                }`}
                placeholder="123456"
              />
              {otpForm.formState.errors.otp && (
                <p className="text-red-500 text-xs mt-1">
                  {otpForm.formState.errors.otp.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={verifying}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
            >
              {verifying ? 'Verifying…' : 'Verify and continue'}
            </button>
          </form>
          <p className="mt-6 text-sm text-center text-gray-500">
            <Link href="/login" className="text-blue-600 hover:underline font-medium">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Sign in</h1>
        <p className="text-sm text-gray-500 mb-6">
          One login for customers, carriers, and staff. You only open the area
          for your account role.
        </p>

        {errors.root && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            {errors.root.message}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              autoComplete="email"
              {...register('email')}
              className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.email ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="you@example.com"
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                {...register('password')}
                className={`w-full border rounded-lg px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.password ? 'border-red-400 bg-red-50' : 'border-gray-300'
                }`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-0.5">
            <label className="flex items-start gap-2.5 cursor-pointer select-none min-w-0">
              <input
                type="checkbox"
                {...register('rememberMe')}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-300 text-blue-600 focus:ring-2 focus:ring-blue-500/30 focus:ring-offset-0"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-zinc-800">
                  Keep me signed in
                </span>
                <span className="block text-[11px] leading-snug text-zinc-500">
                  Stay logged in for 30 days on this device
                </span>
              </span>
            </label>
            <Link
              href="/forgot-password"
              className="shrink-0 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 text-sm text-center text-gray-500 space-y-2">
          <p>
            New customer?{' '}
            <Link
              href="/register"
              className="text-blue-600 hover:underline font-medium"
            >
              Create account
            </Link>
          </p>
          <p>
            Transport company?{' '}
            <Link
              href="/carrier-register"
              className="text-blue-600 hover:underline font-medium"
            >
              Register as carrier
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
