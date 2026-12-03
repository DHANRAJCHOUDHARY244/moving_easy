import { z } from 'zod'

const emailField = z
  .string()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')

const passwordMin6 = z
  .string()
  .min(1, 'Password is required')
  .min(6, 'Password must be at least 6 characters')

const passwordMin8 = z
  .string()
  .min(1, 'Password is required')
  .min(8, 'Password must be at least 8 characters')

const confirmPassword = z.string().min(1, 'Please confirm your password')

const nzPhoneRegex = /^(?:\+64|0)[2-9]\d{6,9}$/

const phoneField = z
  .string()
  .min(1, 'Phone number is required')
  .transform((val) => val.replace(/\s+/g, ''))
  .pipe(
    z
      .string()
      .regex(
        nzPhoneRegex,
        'Please enter a valid NZ phone number (e.g. 021 234 5678)',
      ),
  )

const firstName = z.string().min(1, 'First name is required')
const lastName = z.string().min(1, 'Last name is required')

export const loginSchema = z.object({
  email: emailField,
  password: passwordMin6,
  rememberMe: z.boolean().optional().default(true),
  remember: z.boolean().optional(),
})

export const forgotPasswordSchema = z.object({
  email: emailField,
})

export const otpSchema = z.object({
  otp: z
    .string()
    .min(1, 'OTP is required')
    .regex(/^\d{6,8}$/, 'Enter the 6-digit code from your email'),
})

export const otpVerifySchema = z.object({
  email: emailField,
  otp: z
    .string()
    .min(1, 'OTP is required')
    .regex(/^\d{6,8}$/, 'Enter the 6-digit code from your email'),
  purpose: z.enum(['VERIFY_OTP', 'FORGOT_PASSWORD_OTP']),
})

export const resetPasswordSchema = z
  .object({
    password: passwordMin8,
    confirmPassword,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const setPasswordSchema = z
  .object({
    password: passwordMin8,
    confirmPassword,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const registerSchema = z
  .object({
    first_name: firstName,
    email: emailField,
    phone: phoneField,
    timezone: z.string().min(1, 'Timezone is required'),
    password: passwordMin8,
    confirmPassword,
    role: z.enum(['customer', 'carrier']).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const carrierIdentitySchema = z
  .object({
    first_name: firstName,
    last_name: lastName,
    date_of_birth: z
      .string()
      .min(1, 'Date of birth is required')
      .refine((dob) => new Date(dob) <= new Date(), 'Date of birth cannot be in the future')
      .refine((dob) => {
        const age =
          (Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        return age >= 16
      }, 'You must be at least 16 years old'),
    email: emailField,
    password: passwordMin8,
    confirmPassword,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
