'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Truck,
  Package,
  CreditCard,
  Users,
  LogOut,
  ScrollText,
  Settings,
  Bell,
} from 'lucide-react'
import { useNotifications } from '@/components/notifications/NotificationProvider'

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/carriers', label: 'Carriers', icon: Truck, badgeKey: 'pendingCarriers' },
  { href: '/admin/members', label: 'Members', icon: Users },
  { href: '/admin/jobs', label: 'Jobs', icon: Package },
  { href: '/admin/transactions', label: 'Transactions', icon: CreditCard },
  { href: '/admin/audit', label: 'Audit', icon: ScrollText },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
]

export default function AdminNav({ pendingCarriers = 0 }) {
  const pathname = usePathname()
  const { unreadCount, openDrawer, live } = useNotifications()

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' })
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

  const activeLabel =
    NAV.find((item) =>
      item.href === '/admin'
        ? pathname === '/admin'
        : pathname.startsWith(item.href),
    )?.label || 'Admin'

  return (
    <>
      {/* Mobile: compact title strip — tabs live in MobileBottomBar */}
      <div className="md:hidden bg-white border-b px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
            Admin
          </p>
          <p className="text-sm font-bold text-zinc-900 truncate">{activeLabel}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            className="relative flex items-center justify-center rounded-lg px-2.5 py-2 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
            aria-label="Notifications"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
            {live && (
              <span className="absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600"
            aria-label="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* Desktop / tablet tab bar */}
      <nav className="hidden md:block bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between gap-2">
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {NAV.map((item) => {
              const Icon = item.icon
              const isActive =
                pathname.startsWith(item.href) &&
                (item.href === '/admin' ? pathname === '/admin' : true)
              const badge =
                item.badgeKey === 'pendingCarriers' && pendingCarriers > 0
                  ? pendingCarriers
                  : null

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-4 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                  {badge != null && (
                    <span className="min-w-[1.25rem] h-5 px-1.5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={openDrawer}
              className="relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-gray-500 transition-colors hover:bg-zinc-50 hover:text-gray-900"
              aria-label="Notifications"
            >
              <Bell size={16} />
              <span className="hidden lg:inline">Alerts</span>
              {unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1.5 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
              {live && unreadCount === 0 && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              )}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </nav>
    </>
  )
}
