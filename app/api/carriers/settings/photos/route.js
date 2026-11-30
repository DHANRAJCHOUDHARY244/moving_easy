export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { uploadToS3, UploadError } from '@/lib/uploadToS3'
import { serverError } from '@/lib/api-errors'
import { notifyAdminIfReadyForReview } from '@/lib/notify-admin-ready'

export async function POST(req) {
  try {
    const user = await getAuthUser()
  const supabase = await createClient()
    if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

    const formData = await req.formData()
    const file = formData.get('file')

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const { key, url } = await uploadToS3({ buffer, folder: 'carrier-photos' })

    // Get current photos array
    const { data: carrier } = await supabase
      .from('carrier_profiles')
      .select('photos')
      .eq('id', user.id)
      .single()

    const currentPhotos = Array.isArray(carrier?.photos) ? carrier.photos : []
    const updatedPhotos = [...currentPhotos, url]

    const { error } = await supabase
      .from('carrier_profiles')
      .update({ photos: updatedPhotos })
      .eq('id', user.id)

    if (error) return serverError('carriers/settings/photos', error)

    // First photo becomes account avatar when none set yet
    if (currentPhotos.length === 0) {
      await supabase
        .from('profiles')
        .update({ avatar_url: url })
        .eq('id', user.id)
    }

    await notifyAdminIfReadyForReview(user.id)
    return NextResponse.json({ data: { url, key } })
  } catch (err) {
    if (err instanceof UploadError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    console.error('[photos:POST]', err)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
