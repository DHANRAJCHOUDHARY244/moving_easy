import { NextResponse } from 'next/server'

/**
 * Legacy env-cookie admin login is retired.
 * Staff use the same /login form (Supabase) with profiles.is_admin.
 */
export async function POST() {
  return NextResponse.json(
    {
      error: 'Use /login with your staff account. Separate admin login is disabled.',
      redirect: '/login?redirect=/admin',
    },
    { status: 410 },
  )
}
