import {
  ArrowUpRight,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { ThemeToggle } from '../components/ThemeToggle'
import { Logo } from '../components/ui/Logo'
import { useToast } from '../components/ui/toast'

export type PortalNavItem = {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

type DashboardShellProps = {
  portalLabel: string
  title: string
  loginPath: string
  nav: PortalNavItem[]
}

export function DashboardShell({
  portalLabel,
  title,
  loginPath,
  nav,
}: DashboardShellProps) {
  const { user, profile, signOut } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'TripMate'
  const initial = displayName.charAt(0).toUpperCase()

  useEffect(() => {
    if (!menuOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  async function handleSignOut() {
    await signOut()
    notify('Signed out.')
    navigate(loginPath, { replace: true })
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-forest text-cream">
      <div className="border-b border-white/10 px-5 py-5">
        <Link to="/" aria-label="TripMate Bangladesh — home" className="inline-flex rounded-xl">
          <Logo />
        </Link>
        <div className="mt-4 flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
          <span className="text-[10px] font-bold tracking-[0.18em] text-cream/60 uppercase">
            {portalLabel}
          </span>
        </div>
      </div>

      <nav aria-label={`${portalLabel} navigation`} className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {nav.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
                      isActive
                        ? 'bg-white/10 text-cream shadow-[inset_3px_0_0_var(--color-lime)]'
                        : 'text-cream/60 hover:bg-white/5 hover:text-cream'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime text-[12px] font-extrabold text-on-lime"
          >
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-bold">{displayName}</p>
            <p className="truncate text-[10.5px] text-cream/70">{user?.email}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-2">
          <Link to="/" className="btn btn-ghost-light btn-sm w-full justify-between">
            View public site
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="btn btn-ghost-light btn-sm w-full justify-between text-cream/80"
          >
            Sign out
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[110] focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-cream"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[17rem] lg:block">{sidebar}</aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 cursor-default bg-forest-deep/45 backdrop-blur-[2px]"
          />
          <div className="relative h-full w-[17rem] shadow-soft">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-3 z-10 grid h-9 w-9 place-items-center rounded-full text-cream/70 transition hover:bg-white/10 hover:text-cream"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[17rem]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-canvas/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-ink ring-1 ring-line lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-2xs font-bold tracking-[0.16em] text-muted uppercase">
                {portalLabel}
              </p>
              <p className="truncate text-[14px] font-extrabold tracking-[-0.02em]">{title}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="hidden items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted ring-1 ring-line sm:inline-flex">
              <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
              {user?.email}
            </span>
            <Link
              to="/"
              className="hidden rounded-full px-3 py-1.5 text-[12px] font-bold text-accent transition hover:bg-lime-soft sm:inline-flex"
            >
              Public site
            </Link>
          </div>
        </header>

        <main id="portal-main" tabIndex={-1} className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
