'use client'

import { useRef, useState } from 'react'
import { Camera, User } from 'lucide-react'
import { toast } from 'sonner'
import { ACCEPT, checkFileClient } from '@/lib/upload-rules'

/**
 * Circular progress ring around any user's avatar.
 * Uploads via shared /api/profile/avatar for all roles.
 */
export default function ProfileCompletionAvatar({
  src = null,
  name = '',
  percent = 0,
  size = 96,
  editable = false,
  onUploaded,
  className = '',
}) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(null)
  const displaySrc = preview || src
  const stroke = Math.max(4, Math.round(size * 0.06))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const offset = circumference - (clamped / 100) * circumference
  const initial = (name || '?').charAt(0).toUpperCase()

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const problem = checkFileClient(file)
    if (problem) {
      toast.error(problem)
      e.target.value = ''
      return
    }

    setUploading(true)
    const localUrl = URL.createObjectURL(file)
    setPreview(localUrl)

    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(json.error || 'Upload failed')
        setPreview(null)
        setUploading(false)
        return
      }

      const url = json.url || json.profile?.avatar_url
      if (url) {
        setPreview(url)
        onUploaded?.(url, json.profile)
        toast.success('Profile photo updated')
      }
    } catch {
      toast.error('Upload failed')
      setPreview(null)
    }
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        className="absolute inset-0 -rotate-90"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e4e4e7"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={clamped >= 100 ? '#0d9488' : '#f59e0b'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>

      <div
        className="relative overflow-hidden rounded-full bg-zinc-100 ring-2 ring-white"
        style={{
          width: size - stroke * 2 - 4,
          height: size - stroke * 2 - 4,
        }}
      >
        {displaySrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={displaySrc}
            alt={name || 'Profile'}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-white">
            {initial && initial !== '?' ? (
              <span className="text-2xl font-bold">{initial}</span>
            ) : (
              <User size={size * 0.28} />
            )}
          </div>
        )}
      </div>

      <span className="absolute -bottom-1 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-zinc-800 shadow ring-1 ring-zinc-200">
        {clamped}%
      </span>

      {editable && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT.image}
            className="hidden"
            onChange={handleFile}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="absolute bottom-1 right-1 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-white shadow-md hover:bg-black disabled:opacity-60"
            aria-label="Upload profile photo"
          >
            <Camera size={14} />
          </button>
        </>
      )}
    </div>
  )
}
