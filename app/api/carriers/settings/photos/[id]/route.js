import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'

// DELETE ?key=... — remove a photo by S3 key
export async function DELETE(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const key = searchParams.get('key')
  if (!key) return NextResponse.json({ error: 'Missing key' }, { status: 400 })

  const { data: carrier } = await supabase
    .from('carrier_profiles')
    .select('photos')
    .eq('id', user.id)
    .single()

  const currentPhotos = carrier?.photos ?? []
  const updatedPhotos = currentPhotos.filter((url) => !url.includes(key))

  const { error } = await supabase
    .from('carrier_profiles')
    .update({ photos: updatedPhotos })
    .eq('id', user.id)

  if (error) return serverError('carriers/settings/photos/[id]', error)
  return NextResponse.json({ success: true })
}
