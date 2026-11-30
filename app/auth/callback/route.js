import { NextResponse } from 'next/server'

/** Legacy Supabase OAuth callback — auth now uses JWT cookies. */
export async function GET(request) {
  return NextResponse.redirect(new URL('/login', request.url))
}