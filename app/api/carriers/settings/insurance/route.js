import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { privateFileUrl } from '@/lib/upload-rules'
import { serverError } from '@/lib/api-errors'
import { notifyAdminIfReadyForReview } from '@/lib/notify-admin-ready'

export async function POST(req) {
  try {
    const user = await getAuthUser()
  const supabase = await createClient()
    if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const providerName = String(body.provider_name ?? '').trim().slice(0, 120)
    const coverage =
      body.coverage_amount === '' || body.coverage_amount == null
        ? null
        : Number(body.coverage_amount)
    const goodsTransitProvider =
      String(body.goods_and_transit_provider ?? '').trim().slice(0, 120) || null
    const goodsTransit =
      body.goods_and_transit_amount === '' || body.goods_and_transit_amount == null
        ? null
        : Number(body.goods_and_transit_amount)
    const proofKey = body.proof_key || null

    if (!providerName) {
      return NextResponse.json({ error: 'Enter the insurance provider' }, { status: 400 })
    }
    if (coverage !== null && (!Number.isFinite(coverage) || coverage < 0 || coverage > 1e10)) {
      return NextResponse.json({ error: 'Enter a valid coverage amount' }, { status: 400 })
    }
    if (
      goodsTransit !== null &&
      (!Number.isFinite(goodsTransit) || goodsTransit < 0 || goodsTransit > 1e10)
    ) {
      return NextResponse.json(
        { error: 'Enter a valid Goods & Transit amount' },
        { status: 400 },
      )
    }
    // The proof must be a file this carrier uploaded — never an arbitrary URL.
    if (proofKey && !proofKey.startsWith(`private/carrier-documents/${user.id}/`)) {
      return NextResponse.json({ error: 'Invalid proof file' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('carrier_insurance')
      .insert({
        carrier_id: user.id,
        provider_name: providerName,
        coverage_amount: coverage,
        goods_and_transit_provider: goodsTransitProvider,
        goods_and_transit_amount: goodsTransit,
        proof_url: privateFileUrl(proofKey),
        proof_key: proofKey,
        status: 'pending',
      })
      .select()
      .single()

    if (error) return serverError('carriers/settings/insurance', error)
    await notifyAdminIfReadyForReview(user.id)
    return NextResponse.json({ data })
  } catch (err) {
    console.error('[insurance:POST]', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
