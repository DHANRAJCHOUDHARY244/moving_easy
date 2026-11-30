import { redirect } from 'next/navigation'

/** Legacy link target — OTP reset lives on /forgot-password */
export default function ResetPasswordRedirectPage() {
  redirect('/forgot-password')
}
