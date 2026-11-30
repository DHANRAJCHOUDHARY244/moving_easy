'use client'

export default function LogoutButton() {
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    } catch {
      /* still leave the session UI */
    }
    try {
      const { disconnectSocket } = await import('@/lib/socket-client')
      disconnectSocket()
    } catch {
      /* ignore */
    }
    window.location.assign('/login')
  }

  return (
    <button
      onClick={handleLogout}
      className="pb-3 text-sm text-gray-500 hover:text-gray-900"
    >
      Logout
    </button>
  )
}
