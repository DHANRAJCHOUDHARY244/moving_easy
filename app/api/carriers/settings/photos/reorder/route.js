import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { serverError } from '@/lib/api-errors'

export async function POST(req) {
  const user = await getAuthUser()
  const supabase = await createClient()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await req.json()
  let { fromIndex, toIndex, makeProfile } = body

  const { data: carrier } = await supabase
    .from('carrier_profiles')
    .select('photos')
    .eq('id', user.id)
    .single()

  const photos = [...(carrier?.photos ?? [])]
  if (!photos.length) {
    return NextResponse.json({ error: 'No photos' }, { status: 400 })
  }

  // Newly uploaded photo is last — promote to profile (index 0)
  if (makeProfile === true || fromIndex === -1) {
    fromIndex = photos.length - 1
    toIndex = 0
  }

  if (
    fromIndex < 0 ||
    fromIndex >= photos.length ||
    toIndex < 0 ||
    toIndex >= photos.length
  ) {
    return NextResponse.json({ error: 'Invalid index' }, { status: 400 })
  }

  const [moved] = photos.splice(fromIndex, 1)
  photos.splice(toIndex, 0, moved)

  const { error } = await supabase
    .from('carrier_profiles')
    .update({ photos })
    .eq('id', user.id)

  if (error) return serverError('carriers/settings/photos/reorder', error)

  if (photos[0]) {
    await supabase
      .from('profiles')
      .update({ avatar_url: photos[0] })
      .eq('id', user.id)
  }

  return NextResponse.json({ success: true, photos })
}
