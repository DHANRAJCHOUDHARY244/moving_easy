import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/db'
import { serverError } from '@/lib/api-errors'
import { requireAdminApi } from '@/lib/require-admin'

export async function POST(req) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  try {
    const { id, status } = await req.json()

    if (!['approved', 'disapproved'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // Use SECURITY DEFINER RPC to bypass the insurance trigger
    const { error } = await supabase.rpc('admin_review_document', {
      p_document_id: id,
      p_status: status,
      p_reviewed_at: new Date().toISOString(),
    })

    if (error) {
      return serverError('admin/review/document', error)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    return serverError('admin/review/document', err)
  }
}
