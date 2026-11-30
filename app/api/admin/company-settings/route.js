import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/require-admin'
import {
  getCompanySettings,
  updateCompanySettings,
} from '@/lib/company-settings'
import { serverError } from '@/lib/api-errors'

export async function GET() {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  try {
    const settings = await getCompanySettings()
    return NextResponse.json({ settings })
  } catch (err) {
    return serverError('admin/company-settings GET', err)
  }
}

export async function PATCH(req) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  try {
    const body = await req.json().catch(() => ({}))
    const settings = await updateCompanySettings(
      {
        platform_fee_rate: body.platform_fee_rate,
        min_wallet_to_quote: body.min_wallet_to_quote,
      },
      { actorId: gate.user?.id },
    )
    return NextResponse.json({ success: true, settings })
  } catch (err) {
    if (err?.message?.includes('must be')) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    return serverError('admin/company-settings PATCH', err)
  }
}
