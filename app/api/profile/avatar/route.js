export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { uploadToS3, UploadError } from '@/lib/uploadToS3'
import { serverError } from '@/lib/api-errors'

export async function POST(req) {
  try {
    const user = await getAuthUser()
    const supabase = await createClient()
    if (!user) {
      return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file')
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const { url } = await uploadToS3({ buffer, folder: 'user-avatars' })

    const { data: profile, error } = await supabase
      .from('profiles')
      .update({ avatar_url: url })
      .eq('id', user.id)
      .select(
        'id, email, first_name, last_name, phone, role, is_admin, avatar_url, date_of_birth, timezone, email_verified_at',
      )
      .single()

    if (error) return serverError('profile/avatar', error)

    // Carriers: keep fleet photos in sync (avatar as photos[0])
    const { data: carrier } = await supabase
      .from('carrier_profiles')
      .select('id, photos')
      .eq('id', user.id)
      .maybeSingle()

    if (carrier) {
      const photos = Array.isArray(carrier.photos) ? [...carrier.photos] : []
      const without = photos.filter((p) => p !== url)
      const next = [url, ...without]
      await supabase
        .from('carrier_profiles')
        .update({ photos: next })
        .eq('id', user.id)
    }

    return NextResponse.json({ success: true, url, profile })
  } catch (err) {
    if (err instanceof UploadError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    console.error('[profile/avatar]', err)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
