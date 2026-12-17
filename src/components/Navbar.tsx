import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth'
import type { Profile } from '../context/auth'
import { useLanguage } from '../context/language'
import { hasPortalAccess } from '../lib/roles'
import { LanguageToggle } from './LanguageToggle'
import { ThemeToggle } from './ThemeToggle'
import { Logo } from './ui/Logo'
import { useToast } from './ui/toast'

type AuthMode = 'login' | 'signup'

type NavbarProps = {
  onOpenAuth: (mode: AuthMode) => void
}

const sectionIds = ['home', 'experiences', 'destinations', 'how-it-works', 'about']

export function Navbar({ onOpenAuth }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const reduceMotion = useReducedMotion()
  const location = useLocation()
  const menuRef = useRef<HTMLDivElement>(null)
  const { user, profile, roles, signOut, loading } = useAuth()
  const { notify } = useToast()
  const { t } = useLanguage()

  const links = [
    { label: t('nav.home'), to: '/', id: 'home' },
    { label: t('nav.explore'), to: '/explore', id: 'explore' },
    { label: t('nav.guides'), to: '/guides', id: 'guides' },
    { label: t('nav.destinations'), to: '/destinations', id: 'destinations' },
    { label: t('nav.planTrip'), to: '/plan-trip', id: 'plan-trip' },
    { label: t('nav.studentPlanner'), to: '/student-planner', id: 'student-planner' },
    { label: t('nav.howItWorks'), to: '/#how-it-works', id: 'how-it-works' },
    { label: t('nav.aboutUs'), to: '/#about', id: 'about' },
  ]

  const isHome = location.pathname === '/'
  const solid = scrolled || open || !isHome
  const active = isHome
    ? activeSection
    : (links.find((link) => {
        if (link.to.includes('#') || link.to === '/') return false
        return location.pathname === link.to || location.pathname.startsWith(`${link.to}/`)
      })?.id ?? null)

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Traveller'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!isHome) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id)
        }
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: 0 },
    )

    for (const id of sectionIds) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }

    return () => observer.disconnect()
  }, [isHome])

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!menuOpen) return

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  function handleAuth(mode: AuthMode) {
    setOpen(false)
    onOpenAuth(mode)
  }

  async function handleSignOut() {
    setMenuOpen(false)
    setOpen(false)
    await signOut()
    notify('Signed out.')
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        solid
          ? 'bg-surface/95 shadow-[0_12px_40px_-30px_rgba(18,59,50,0.55)] backdrop-blur-xl'
          : 'bg-transparent'
      }`}
    >
      <nav aria-label="Primary" className="container-x flex h-20 items-center justify-between gap-6">
        <Link
          to="/"
          className="rounded-xl focus-visible:outline-offset-4"
          aria-label="TripMate Bangladesh — home"
          onClick={() => {
            setOpen(false)
            setMenuOpen(false)
          }}
        >
          <Logo dark={solid} />
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => {
            const isActive = active === link.id
            return (
              <Link
                key={link.id}
                to={link.to}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`group relative inline-flex shrink-0 items-center justify-center rounded-full px-3 py-2 text-[13.5px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-[color,transform] duration-200 hover:-translate-y-0.5 ${
                  isActive
                    ? solid
                      ? 'text-ink'
                      : 'text-cream'
                    : solid
                      ? 'text-muted hover:text-brand'
                      : 'text-cream/65 hover:text-brand'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 scale-90 rounded-full bg-lime opacity-0 transition duration-200 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100"
                />
                <span className="relative">{link.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-lime transition duration-200 group-hover:bg-forest/35 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </Link>
            )
          })}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          <LanguageToggle />
          {loading ? (
            <div
              className={`h-9 w-28 animate-pulse rounded-full ${solid ? 'bg-line/70' : 'bg-white/20'}`}
              aria-hidden="true"
            />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 ring-1 transition ${
                  solid
                    ? 'bg-surface text-ink ring-line hover:ring-forest/25'
                    : 'bg-white/10 text-cream ring-white/20 hover:bg-white/15'
                }`}
              >
                <UserAvatar profile={profile} email={user.email} />
                <span className="max-w-[8.5rem] truncate text-[13px] font-bold">{displayName}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {menuOpen ? (
                  <motion.div
                    role="menu"
                    initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.18,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lift"
                  >
                    <div className="px-3 py-2">
                      <p className="truncate text-[13px] font-bold text-ink">{displayName}</p>
                      <p className="truncate text-[11px] text-muted">{user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-line" />
                    <NavMenuItem
                      to="/dashboard"
                      icon={LayoutDashboard}
                      onClick={() => setMenuOpen(false)}
                    >
                      {t('nav.dashboard')}
                    </NavMenuItem>
                    <NavMenuItem
                      to="/saved-trips"
                      icon={Bookmark}
                      onClick={() => setMenuOpen(false)}
                    >
                      {t('nav.savedTrips')}
                    </NavMenuItem>
                    <NavMenuItem
                      to="/bookings"
                      icon={CalendarDays}
                      onClick={() => setMenuOpen(false)}
                    >
                      {t('nav.myBookings')}
                    </NavMenuItem>
                    <NavMenuItem
                      to="/profile"
                      icon={UserRound}
                      onClick={() => setMenuOpen(false)}
                    >
                      {t('nav.profile')}
                    </NavMenuItem>
                    {!hasPortalAccess(roles, 'guide') ? (
                      <NavMenuItem
                        to="/guide/apply"
                        icon={BadgeCheck}
                        onClick={() => setMenuOpen(false)}
                      >
                        {t('footer.becomeGuide')}
                      </NavMenuItem>
                    ) : null}
                    {hasPortalAccess(roles, 'guide') ? (
                      <NavMenuItem
                        to="/guide"
                        icon={BadgeCheck}
                        onClick={() => setMenuOpen(false)}
                      >
                        {t('nav.guidePortal')}
                      </NavMenuItem>
                    ) : null}
                    {hasPortalAccess(roles, 'admin') ? (
                      <NavMenuItem
                        to="/admin"
                        icon={ShieldCheck}
                        onClick={() => setMenuOpen(false)}
                      >
                        {t('nav.adminPortal')}
                      </NavMenuItem>
                    ) : null}
                    <div className="my-1 h-px bg-line" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-semibold text-clay transition hover:bg-clay/8"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {t('nav.logout')}
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className={`rounded-full px-3 py-2 text-[13.5px] font-semibold transition-colors ${
                  solid ? 'text-muted hover:text-ink' : 'text-cream/75 hover:text-cream'
                }`}
              >
                {t('nav.login')}
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="btn btn-lime btn-sm group"
              >
                {t('nav.signUp')}
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          className={`grid h-11 w-11 place-items-center rounded-full ring-1 transition-colors lg:hidden ${
            solid
              ? 'bg-canvas text-ink ring-line'
              : 'bg-white/10 text-cream ring-white/20 backdrop-blur-sm'
          }`}
        >
          {open ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </nav>

      <AnimatePresence>
        {open ? (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation menu"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="fixed inset-0 top-20 z-40 cursor-default bg-forest-deep/35 backdrop-blur-[2px] lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.div
              id="mobile-menu"
              initial={reduceMotion ? false : { opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-0 top-20 z-50 max-h-[calc(100vh-5rem)] overflow-y-auto border-b border-line bg-canvas px-5 pt-4 pb-8 shadow-[0_30px_60px_-30px_rgba(18,59,50,0.4)] lg:hidden"
            >
              <div className="mx-auto max-w-lg">
                <div className="flex flex-col">
                  {links.map((link, index) => (
                    <motion.div
                      key={link.id}
                      initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.25,
                        delay: reduceMotion ? 0 : index * 0.04,
                      }}
                    >
                      <Link
                        to={link.to}
                        onClick={() => setOpen(false)}
                        className={`flex items-center justify-between border-b border-line/80 py-4 text-[17px] font-bold tracking-[-0.02em] ${
                          active === link.id ? 'text-brand' : 'text-ink'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          {active === link.id ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/30" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-line" />
                          )}
                          {link.label}
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-muted" aria-hidden="true" />
                      </Link>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-center gap-2 lg:hidden">
                  <ThemeToggle />
                  <LanguageToggle />
                </div>

                {loading ? (
                  <div
                    className="mt-6 h-11 animate-pulse rounded-full bg-line/70"
                    aria-hidden="true"
                  />
                ) : user ? (
                  <div className="mt-6 rounded-2xl border border-line bg-surface p-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar profile={profile} email={user.email} />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold">{displayName}</p>
                        <p className="truncate text-[11px] text-muted">{user.email}</p>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-2">
                      <Link
                        to="/dashboard"
                        onClick={() => setOpen(false)}
                        className="btn btn-light btn-sm justify-between"
                      >
                        Dashboard
                        <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/saved-trips"
                        onClick={() => setOpen(false)}
                        className="btn btn-light btn-sm justify-between"
                      >
                        {t('nav.savedTrips')}
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/bookings"
                        onClick={() => setOpen(false)}
                        className="btn btn-light btn-sm justify-between"
                      >
                        {t('nav.myBookings')}
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setOpen(false)}
                        className="btn btn-light btn-sm justify-between"
                      >
                        Profile
                        <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {!hasPortalAccess(roles, 'guide') ? (
                        <Link
                          to="/guide/apply"
                          onClick={() => setOpen(false)}
                          className="btn btn-light btn-sm justify-between"
                        >
                          {t('footer.becomeGuide')}
                          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                      {hasPortalAccess(roles, 'guide') ? (
                        <Link
                          to="/guide"
                          onClick={() => setOpen(false)}
                          className="btn btn-light btn-sm justify-between"
                        >
                          {t('nav.guidePortal')}
                          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                      {hasPortalAccess(roles, 'admin') ? (
                        <Link
                          to="/admin"
                          onClick={() => setOpen(false)}
                          className="btn btn-light btn-sm justify-between"
                        >
                          {t('nav.adminPortal')}
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="btn btn-light btn-sm justify-between text-clay"
                      >
                        {t('nav.logout')}
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleAuth('login')}
                      className="btn btn-light w-full"
                    >
                      {t('nav.login')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAuth('signup')}
                      className="btn btn-lime w-full"
                    >
                      {t('nav.signUp')}
                    </button>
                  </div>
                )}

                <p className="mt-5 text-center text-[11px] font-medium tracking-wide text-muted">
                  Made for travellers across Bangladesh.
                </p>
              </div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </header>
  )
}

function UserAvatar({ profile, email }: { profile: Profile | null; email?: string }) {
  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt=""
        className="h-8 w-8 rounded-full object-cover ring-1 ring-line"
        referrerPolicy="no-referrer"
      />
    )
  }

  const initial = (profile?.full_name?.trim().charAt(0) || email?.charAt(0) || 'T').toUpperCase()

  return (
    <span
      aria-hidden="true"
      className="grid h-8 w-8 place-items-center rounded-full bg-forest text-[12px] font-bold text-lime"
    >
      {initial}
    </span>
  )
}

function NavMenuItem({
  to,
  icon: Icon,
  children,
  onClick,
}: {
  to: string
  icon: LucideIcon
  children: string
  onClick: () => void
}) {
  return (
    <Link
      to={to}
      role="menuitem"
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-semibold text-ink transition hover:bg-canvas"
    >
      <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
      {children}
    </Link>
  )
}
