'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Search,
  MessageSquare,
  Package,
  Wallet,
  User,
  Headphones,
} from 'lucide-react'

const NAV = [
  { href: '/dashboard/carrier', label: 'Home', icon: LayoutDashboard },
  { href: '/dashboard/carrier/jobs', label: 'Jobs', icon: Search },
  { href: '/dashboard/carrier/quotes', label: 'Quotes', icon: MessageSquare },
  { href: '/dashboard/carrier/bookings', label: 'Bookings', icon: Package },
  { href: '/dashboard/carrier/wallet', label: 'Wallet', icon: Wallet },
  { href: '/dashboard/carrier/support', label: 'Support', icon: Headphones },
  { href: '/dashboard/carrier/settings', label: 'Settings', icon: User },
]

export default function CarrierLayout({ children }) {
  const pathname = usePathname()

  return (
    <div className="min-h-[50vh] bg-gray-50">
      {/* Desktop / tablet top nav — mobile uses shared MobileBottomBar */}
      <nav className="sticky top-0 z-10 hidden border-b bg-white md:block">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 scrollbar-hide">
          {NAV.map((item) => {
            const Icon = item.icon
            const isActive =
              pathname.startsWith(item.href) &&
              (item.href === '/dashboard/carrier'
                ? pathname === '/dashboard/carrier'
                : true)

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-4 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-teal-600 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-3 sm:px-4 py-4 sm:py-8">{children}</main>
    </div>
  )
}
