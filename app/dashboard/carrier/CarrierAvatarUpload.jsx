'use client'

import { useRouter } from 'next/navigation'
import ProfileCompletionAvatar from '@/components/ProfileCompletionAvatar'

export default function CarrierAvatarUpload({ src, name, percent }) {
  const router = useRouter()
  return (
    <ProfileCompletionAvatar
      src={src}
      name={name}
      percent={percent}
      size={96}
      editable
      onUploaded={() => router.refresh()}
    />
  )
}
