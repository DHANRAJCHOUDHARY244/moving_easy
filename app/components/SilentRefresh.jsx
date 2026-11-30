'use client'

import { useEffect } from 'react'
import { startSilentRefresh } from '@/lib/auth-client'

export default function SilentRefresh() {
  useEffect(() => startSilentRefresh(), [])
  return null
}
