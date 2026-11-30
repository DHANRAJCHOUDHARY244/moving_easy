'use client'

import Link from 'next/link'
import { Package, MessageSquare, Star } from 'lucide-react'

const CARDS = [
  {
    href: '/dashboard/carrier/jobs',
    icon: Package,
    title: 'Available jobs',
    desc: 'Browse and quote on jobs',
  },
  {
    href: '/dashboard/carrier/quotes',
    icon: MessageSquare,
    title: 'My quotes',
    desc: 'Track your submitted quotes',
  },
  {
    href: '/dashboard/carrier/bookings',
    icon: Star,
    title: 'My bookings',
    desc: 'View your confirmed jobs',
  },
]

export default function QuickActions() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
      {CARDS.map(({ href, icon: Icon, title, desc }) => (
        <Link
          key={href}
          href={href}
          className="flex sm:block items-center gap-3 bg-white rounded-xl border border-gray-200 p-4 sm:p-5 min-h-14 hover:shadow-md transition active:bg-gray-50"
        >
          <Icon size={24} className="text-gray-400 shrink-0 sm:mb-2" />
          <div>
            <h3 className="font-semibold text-gray-800 text-sm">{title}</h3>
            <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
          </div>
        </Link>
      ))}
    </div>
  )
}
