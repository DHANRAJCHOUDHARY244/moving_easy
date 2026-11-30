'use client'

let audio = null
let unlocked = false

function getAudio() {
  if (typeof window === 'undefined') return null
  if (!audio) {
    audio = new Audio('/sounds/notification.wav')
    audio.preload = 'auto'
    audio.volume = 0.85
  }
  return audio
}

/** Call once after a user gesture so later autoplay is allowed. */
export function unlockNotificationSound() {
  if (unlocked || typeof window === 'undefined') return
  const a = getAudio()
  if (!a) return
  a.muted = true
  a
    .play()
    .then(() => {
      a.pause()
      a.currentTime = 0
      a.muted = false
      unlocked = true
    })
    .catch(() => {})
}

export function playNotificationSound() {
  if (typeof window === 'undefined') return
  const a = getAudio()
  if (!a) return
  try {
    a.currentTime = 0
    const p = a.play()
    if (p?.catch) p.catch(() => {})
  } catch {
    // Autoplay blocked — ignore
  }
}
