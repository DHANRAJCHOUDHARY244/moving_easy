'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home,
  Search,
  Package,
  User,
  LayoutDashboard,
  Truck,
  MessageSquare,
  LogIn,
  Calculator,
  Settings,
  Wallet,
  Headphones,
} from 'lucide-react'

function itemActive(pathname, href, exact = false) {
  if (exact) return pathname === href
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

function Tab({ href, label, icon: Icon, active, badge }) {
  return (
    <Link
      href={href}
      className={`relative flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] text-[10px] font-semibold transition-colors ${
        active ? 'text-teal-700' : 'text-zinc-500'
      }`}
    >
      <span className="relative">
        <Icon size={22} strokeWidth={active ? 2.4 : 1.9} />
        {badge > 0 && (
          <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-600 px-1 text-[9px] font-bold text-white">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </span>
      <span className="truncate max-w-full">{label}</span>
      {active && (
        <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-teal-600" />
      )}
    </Link>
  )
}

function tabsFor({ role, isAdmin, unreadCount, pendingCarriers }) {
  if (isAdmin) {
    return [
      { href: '/admin', label: 'Home', icon: LayoutDashboard, exact: true },
      {
        href: '/admin/carriers',
        label: 'Carriers',
        icon: Truck,
        badge: pendingCarriers,
      },
      { href: '/admin/support', label: 'Support', icon: Headphones },
      {
        href: '/admin/settings',
        label: 'Settings',
        icon: Settings,
      },
      { href: '/dashboard/account', label: 'Account', icon: User },
    ]
  }
  if (role === 'carrier') {
    return [
      { href: '/dashboard/carrier', label: 'Home', icon: Home, exact: true },
      { href: '/dashboard/carrier/jobs', label: 'Jobs', icon: Search },
      {
        href: '/dashboard/carrier/quotes',
        label: 'Quotes',
        icon: MessageSquare,
        badge: unreadCount,
      },
      { href: '/dashboard/carrier/support', label: 'Support', icon: Headphones },
      {
        href: '/dashboard/carrier/settings',
        label: 'Settings',
        icon: Settings,
      },
    ]
  }
  if (role) {
    return [
      { href: '/', label: 'Home', icon: Home, exact: true },
      { href: '/get-prices', label: 'Get quote', icon: Calculator },
      { href: '/dashboard/jobs', label: 'My jobs', icon: Package, badge: unreadCount },
      { href: '/dashboard/support', label: 'Support', icon: Headphones },
      { href: '/dashboard/account', label: 'Account', icon: User },
    ]
  }
  return [
    { href: '/', label: 'Home', icon: Home, exact: true },
    { href: '/get-prices', label: 'Get quote', icon: Calculator },
    { href: '/reviews', label: 'Reviews', icon: Search },
    { href: '/login', label: 'Login', icon: LogIn },
    { href: '/register', label: 'Join', icon: User },
  ]
}

export default function MobileBottomBar({
  role = null,
  isAdmin = false,
  unreadCount = 0,
  pendingCarriers = 0,
}) {
  const pathname = usePathname()
  // Auth screens: keep keyboard space free
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/carrier-register') ||
    pathname.startsWith('/verify-email') ||
    pathname.startsWith('/set-password') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/admin/login')
  ) {
    return null
  }

  const tabs = tabsFor({ role, isAdmin, unreadCount, pendingCarriers })

  return (
    <nav
      aria-label="Mobile primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-lg">
        {tabs.map((tab) => (
          <Tab
            key={tab.href + tab.label}
            href={tab.href}
            label={tab.label}
            icon={tab.icon}
            badge={tab.badge || 0}
            active={itemActive(pathname, tab.href, tab.exact)}
          />
        ))}
      </div>
    </nav>
  )
}
