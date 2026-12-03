'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import {
  Truck,
  Menu,
  X,
  ChevronDown,
  User,
  LogOut,
  Info,
  Phone,
  Settings,
  LayoutDashboard,
  Lock,
  Bell,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import MobileBottomBar from '@/components/layout/MobileBottomBar'
import { useNotifications } from '@/components/notifications/NotificationProvider'
import { apiPost } from '@/lib/api/client'

const MOBILE_VARIANTS = {
  closed: {
    opacity: 0,
    x: '100%',
    transition: { duration: 0.3, ease: [0.32, 0.72, 0, 1] },
  },
  open: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.4, ease: [0.32, 0.72, 0, 1] },
  },
}

const ITEM_VARIANTS = {
  closed: { opacity: 0, x: 20 },
  open: (i) => ({
    opacity: 1,
    x: 0,
    transition: { delay: 0.1 + i * 0.04, duration: 0.3 },
  }),
}

const RESOURCES_ITEMS = [
  {
    label: 'About us',
    href: '/about',
    icon: Info,
    desc: 'Our story and mission',
  },
  {
    label: 'Contact us',
    href: '/contact',
    icon: Phone,
    desc: 'Get in touch with us',
  },
]

function getNavLinks(role, isAdmin) {
  if (isAdmin) {
    return [
      { label: 'Admin', href: '/admin' },
      { label: 'Reviews', href: '/reviews' },
    ]
  }
  if (role === 'carrier') {
    return [
      { label: 'Home', href: '/dashboard/carrier' },
      { label: 'Browse Jobs', href: '/dashboard/carrier/jobs' },
      { label: 'Quotes', href: '/dashboard/carrier/quotes' },
      { label: 'Bookings', href: '/dashboard/carrier/bookings' },
      { label: 'Wallet', href: '/dashboard/carrier/wallet' },
      { label: 'Support', href: '/dashboard/carrier/support' },
      { label: 'Settings', href: '/dashboard/carrier/settings' },
    ]
  }
  return [
    { label: 'Get Prices', href: '/get-prices' },
    ...(role
      ? [
          { label: 'My Deliveries', href: '/dashboard/jobs' },
          { label: 'Support', href: '/dashboard/support' },
        ]
      : []),
    { label: 'Reviews', href: '/reviews' },
  ]
}

function BellButton({ unreadCount, onClick, className, live = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={live ? 'Open notifications (live)' : 'Open notifications'}
      className={cn(
        'relative flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition-colors',
        className,
      )}
    >
      <Bell size={18} />
      {live && (
        <span
          className="absolute bottom-1 left-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"
          title="Live updates connected"
        />
      )}
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-600 px-1 text-[10px] font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  )
}

function HeaderAvatar({ src, name, percent }) {
  const initial = (name || '?').charAt(0).toUpperCase()
  return (
    <span className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center">
      <span className="h-8 w-8 overflow-hidden rounded-full bg-zinc-900 text-white text-xs font-bold ring-2 ring-white">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center">
            {initial}
          </span>
        )}
      </span>
      {typeof percent === 'number' && (
        <span className="absolute -bottom-1 -right-1 rounded-full bg-white px-1 text-[9px] font-bold text-zinc-800 ring-1 ring-zinc-200 leading-none py-0.5">
          {Math.round(percent)}%
        </span>
      )}
    </span>
  )
}

export default function NavbarClient({
  user,
  firstName,
  role,
  isAdmin = false,
  pendingCarriers = 0,
  avatarUrl = null,
  profilePercent = 0,
}) {
  const isCarrier = !isAdmin && role === 'carrier'
  const roleLabel = isAdmin ? 'staff' : role || 'customer'
  const { unreadCount, openDrawer, live } = useNotifications()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [resourcesOpen, setResourcesOpen] = useState(false)
  const [mobileResourcesOpen, setMobileResourcesOpen] = useState(false)
  const avatarRef = useRef(null)
  const resourcesRef = useRef(null)

  const navLinks = getNavLinks(role, isAdmin)
  const dashboardHref = isAdmin
    ? '/admin'
    : isCarrier
      ? '/dashboard/carrier'
      : '/dashboard'
  const initial = firstName ? firstName.charAt(0).toUpperCase() : '?'

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  useEffect(() => {
    function handleClick(e) {
      if (avatarRef.current && !avatarRef.current.contains(e.target)) {
        setAvatarOpen(false)
      }
    }
    if (avatarOpen) {
      document.addEventListener('mousedown', handleClick)
      return () => document.removeEventListener('mousedown', handleClick)
    }
  }, [avatarOpen])

  useEffect(() => {
    function handleClick(e) {
      if (resourcesRef.current && !resourcesRef.current.contains(e.target)) {
        setResourcesOpen(false)
      }
    }
    if (resourcesOpen) {
      document.addEventListener('mousedown', handleClick)
      return () => document.removeEventListener('mousedown', handleClick)
    }
  }, [resourcesOpen])

  async function handleLogout() {
    try {
      await apiPost('/api/auth/logout', {})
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
    <>
      <header className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 bg-white/95 backdrop-blur-md shadow-lg shadow-slate-200/20 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-24 lg:h-28">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0 py-1">
              <Image
                src="/main/move_eazy_logo.png"
                alt="Moving Easy"
                width={280}
                height={88}
                priority
                className="h-[4.25rem] sm:h-20 lg:h-24 w-auto object-contain"
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 text-slate-600 hover:text-zinc-900 hover:bg-zinc-50"
                >
                  {link.label}
                </Link>
              ))}

              <div ref={resourcesRef} className="relative">
                <button
                  onClick={() => setResourcesOpen((v) => !v)}
                  className="flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 text-slate-600 hover:text-zinc-900 hover:bg-zinc-50"
                >
                  Resources
                  <motion.span
                    animate={{ rotate: resourcesOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex"
                  >
                    <ChevronDown size={14} />
                  </motion.span>
                </button>

                <AnimatePresence>
                  {resourcesOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-full left-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-zinc-100 py-2 z-50"
                    >
                      {RESOURCES_ITEMS.map(
                        ({ label, href, icon: Icon, desc }) => (
                          <Link
                            key={href}
                            href={href}
                            onClick={() => setResourcesOpen(false)}
                            className="flex items-start gap-3 px-4 py-3 hover:bg-zinc-50 transition-colors group"
                          >
                            <span className="mt-0.5 flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-lg bg-zinc-100 group-hover:bg-zinc-200 transition-colors">
                              <Icon size={14} className="text-zinc-600" />
                            </span>
                            <div>
                              <p className="text-sm font-medium text-zinc-900">
                                {label}
                              </p>
                              <p className="text-xs text-zinc-400">{desc}</p>
                            </div>
                          </Link>
                        ),
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </nav>

            <div className="hidden lg:flex items-center gap-3">
              {user ? (
                <>
                  <BellButton unreadCount={unreadCount} onClick={openDrawer} live={live} />
                  <div ref={avatarRef} className="relative">
                    <button
                      onClick={() => setAvatarOpen((v) => !v)}
                      className="relative flex items-center gap-2.5 pl-1.5 pr-3 h-10 rounded-lg bg-zinc-100 hover:bg-zinc-200 transition-colors"
                    >
                      <HeaderAvatar
                        src={avatarUrl}
                        name={firstName || 'User'}
                        percent={profilePercent}
                      />
                      <span className="text-sm font-medium text-zinc-900">
                        {firstName || 'User'}
                      </span>
                    </button>

                    <AnimatePresence>
                      {avatarOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          transition={{ duration: 0.15 }}
                          className="absolute top-full right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-zinc-100 py-2 z-50"
                        >
                          <div className="px-4 py-2 border-b border-zinc-100 flex items-center gap-3">
                            <HeaderAvatar
                              src={avatarUrl}
                              name={firstName || 'User'}
                              percent={profilePercent}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-zinc-900 truncate">
                                {firstName || 'User'}
                              </p>
                              <p className="text-xs text-zinc-500 capitalize">
                                {roleLabel}
                              </p>
                            </div>
                          </div>

                          {!isAdmin && (
                            <Link
                              href={
                                isCarrier
                                  ? '/dashboard/carrier/jobs'
                                  : '/dashboard/jobs'
                              }
                              onClick={() => setAvatarOpen(false)}
                              className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                            >
                              <Truck size={15} />
                              {isCarrier ? 'Browse Jobs' : 'My Jobs'}
                            </Link>
                          )}

                          <Link
                            href={dashboardHref}
                            onClick={() => setAvatarOpen(false)}
                            className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                          >
                            {isAdmin ? (
                              <Lock size={15} />
                            ) : (
                              <LayoutDashboard size={15} />
                            )}
                            {isAdmin ? 'Admin' : 'Dashboard'}
                          </Link>

                          <Link
                            href="/dashboard/account"
                            onClick={() => setAvatarOpen(false)}
                            className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                          >
                            <User size={15} />
                            Account
                          </Link>

                          {isCarrier && (
                            <Link
                              href="/dashboard/carrier/settings"
                              onClick={() => setAvatarOpen(false)}
                              className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                            >
                              <Settings size={15} />
                              Carrier Settings
                            </Link>
                          )}

                          <div className="border-t border-zinc-100 mt-1 pt-1">
                            <button
                              onClick={() => {
                                setAvatarOpen(false)
                                handleLogout()
                              }}
                              className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <LogOut size={15} />
                              Logout
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-medium rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-zinc-900 text-white hover:bg-black transition-colors"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              {user && (
                <BellButton unreadCount={unreadCount} onClick={openDrawer} live={live} />
              )}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="p-2 rounded-lg transition-colors text-slate-600 hover:bg-slate-100"
                aria-label="Toggle menu"
              >
                {mobileOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
            />

            <motion.div
              variants={MOBILE_VARIANTS}
              initial="closed"
              animate="open"
              exit="closed"
              className="fixed top-0 right-0 bottom-0 z-50 w-80 max-w-[85vw] bg-white shadow-2xl lg:hidden flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b border-slate-100">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  prefetch={false}
                  className="flex items-center gap-2"
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-zinc-900">
                    <Truck className="h-4.5 w-4.5 text-white" />
                  </div>
                  <span className="text-lg font-bold text-slate-900">
                    Moving<span className="text-zinc-900">Easy</span>
                  </span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto py-4 px-3">
                {navLinks.map((link, i) => (
                  <motion.div
                    key={link.label}
                    variants={ITEM_VARIANTS}
                    custom={i}
                    initial="closed"
                    animate="open"
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      prefetch={false}
                      className="flex items-center px-4 py-3 text-base font-medium text-slate-700 rounded-xl hover:bg-zinc-50 hover:text-zinc-900 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ))}

                <motion.div
                  variants={ITEM_VARIANTS}
                  custom={navLinks.length}
                  initial="closed"
                  animate="open"
                >
                  <button
                    onClick={() => setMobileResourcesOpen((v) => !v)}
                    className="flex items-center justify-between w-full px-4 py-3 text-base font-medium text-slate-700 rounded-xl hover:bg-zinc-50 hover:text-zinc-900 transition-colors"
                  >
                    Resources
                    <motion.span
                      animate={{ rotate: mobileResourcesOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown size={16} />
                    </motion.span>
                  </button>

                  <AnimatePresence>
                    {mobileResourcesOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden ml-4"
                      >
                        {RESOURCES_ITEMS.map(({ label, href, icon: Icon }) => (
                          <Link
                            key={href}
                            href={href}
                            onClick={() => setMobileOpen(false)}
                            prefetch={false}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-600 rounded-xl hover:bg-zinc-50 hover:text-zinc-900 transition-colors"
                          >
                            <Icon size={14} className="text-zinc-400" />
                            {label}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </nav>

              <div className="p-4 border-t border-slate-100 space-y-2">
                {user ? (
                  <>
                    <div className="flex items-center gap-3 px-2 py-1 mb-2">
                      <HeaderAvatar
                        src={avatarUrl}
                        name={firstName || 'User'}
                        percent={profilePercent}
                      />
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {firstName || 'User'}
                        </p>
                        <p className="text-xs text-zinc-500 capitalize">
                          {roleLabel}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false)
                        openDrawer()
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Bell size={15} />
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-pink-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </button>
                    <Link
                      href={dashboardHref}
                      onClick={() => setMobileOpen(false)}
                      prefetch={false}
                      className="block w-full py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 rounded-lg px-4"
                    >
                      {isAdmin ? 'Admin' : 'Dashboard'}
                    </Link>
                    <Link
                      href="/dashboard/account"
                      onClick={() => setMobileOpen(false)}
                      prefetch={false}
                      className="block w-full py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 rounded-lg px-4"
                    >
                      Account
                    </Link>
                    {isCarrier && (
                      <Link
                        href="/dashboard/carrier/settings"
                        onClick={() => setMobileOpen(false)}
                        prefetch={false}
                        className="block w-full py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 rounded-lg px-4"
                      >
                        Carrier Settings
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setMobileOpen(false)
                        handleLogout()
                      }}
                      className="block w-full py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg px-4 text-left"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      prefetch={false}
                      className="block w-full py-2.5 text-sm font-medium text-center text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50"
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      prefetch={false}
                      className="block w-full py-2.5 text-sm font-semibold text-center text-white bg-zinc-900 rounded-lg hover:bg-black"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {!mobileOpen && (
        <MobileBottomBar
          role={role}
          isAdmin={isAdmin}
          unreadCount={unreadCount || 0}
          pendingCarriers={pendingCarriers}
        />
      )}
    </>
  )
}
