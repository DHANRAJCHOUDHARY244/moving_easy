// Client-safe base identity completion for every role.

export function buildProfileCompletion(profile = {}) {
  const items = [
    {
      key: 'avatar',
      label: 'Upload a profile photo',
      hint: 'Tap the camera on your avatar to upload.',
      done: Boolean(profile.avatar_url),
    },
    {
      key: 'first_name',
      label: 'Add your first name',
      hint: 'Shown on your account and quotes.',
      done: Boolean(profile.first_name?.trim()),
    },
    {
      key: 'last_name',
      label: 'Add your last name',
      hint: 'Helps others identify you.',
      done: Boolean(profile.last_name?.trim()),
    },
    {
      key: 'phone',
      label: 'Add a phone number',
      hint: 'Used for booking updates and support.',
      done: Boolean(profile.phone?.trim()),
    },
    {
      key: 'verified',
      label: 'Verify your email',
      hint: 'Complete email verification if still pending.',
      done: Boolean(profile.email_verified_at),
    },
  ]

  const missing = items.filter((i) => !i.done)
  const doneCount = items.length - missing.length
  const percent = Math.round((doneCount / items.length) * 100)

  return {
    items,
    missing,
    complete: missing.length === 0,
    doneCount,
    total: items.length,
    percent,
  }
}
