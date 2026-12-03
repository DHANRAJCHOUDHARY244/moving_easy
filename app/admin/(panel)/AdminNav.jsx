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
  Activity,
  Headphones,
  BarChart3,
} from 'lucide-react'
import { useNotifications } from '@/components/notifications/NotificationProvider'
import { apiPost } from '@/lib/api/client'

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/carriers', label: 'Carriers', icon: Truck, badgeKey: 'pendingCarriers' },
  { href: '/admin/members', label: 'Members', icon: Users },
  { href: '/admin/jobs', label: 'Jobs', icon: Package },
  { href: '/admin/transactions', label: 'Transactions', icon: CreditCard },
  { href: '/admin/support', label: 'Support', icon: Headphones },
  { href: '/admin/support/ops', label: 'Support ops', icon: BarChart3 },
  { href: '/admin/audit', label: 'Audit', icon: ScrollText },
  { href: '/admin/observability', label: 'Observability', icon: Activity },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
]

export default function AdminNav({ pendingCarriers = 0 }) {
  const pathname = usePathname()
  const { unreadCount, openDrawer, live } = useNotifications()

  const handleLogout = async () => {
    try {
      await apiPost('/api/admin/logout', {})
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

  const activeNav =
    [...NAV]
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) =>
        item.href === '/admin'
          ? pathname === '/admin'
          : pathname === item.href || pathname.startsWith(`${item.href}/`),
      ) || null
  const activeLabel = activeNav?.label || 'Admin'

  return (
    <>
      {/* Mobile: compact title strip — tabs live in MobileBottomBar */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur md:hidden">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-700/80">
            Moving Easy · Admin
          </p>
          <p className="truncate text-sm font-bold text-slate-900">
            {activeLabel}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            className="relative flex items-center justify-center rounded-lg px-2.5 py-2 text-slate-500 hover:bg-teal-50 hover:text-teal-800"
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
      <nav className="hidden border-b border-slate-200/80 bg-white/90 backdrop-blur md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-5">
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {NAV.map((item) => {
              const Icon = item.icon
              const isActive = activeNav?.href === item.href
              const badge =
                item.badgeKey === 'pendingCarriers' && pendingCarriers > 0
                  ? pendingCarriers
                  : null

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-4 text-sm font-medium transition-colors sm:px-4 ${
                    isActive
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-500 hover:text-teal-700'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                  {badge != null && (
                    <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={openDrawer}
              className="relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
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
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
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
