import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Logo } from './ui/Logo'

type AuthMode = 'login' | 'signup'

type NavbarProps = {
  onOpenAuth: (mode: AuthMode) => void
}

const links = [
  { label: 'Home', href: '#home', id: 'home' },
  { label: 'Explore', href: '#experiences', id: 'experiences' },
  { label: 'Destinations', href: '#destinations', id: 'destinations' },
  { label: 'How It Works', href: '#how-it-works', id: 'how-it-works' },
  { label: 'About Us', href: '#about', id: 'about' },
]

const sectionIds = links.map((link) => link.id)

export function Navbar({ onOpenAuth }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')
  const reduceMotion = useReducedMotion()

  const solid = scrolled || open

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: 0 },
    )

    for (const id of sectionIds) {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    }

    return () => observer.disconnect()
  }, [])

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

  function handleAuth(mode: AuthMode) {
    setOpen(false)
    onOpenAuth(mode)
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        solid
          ? 'bg-white/95 shadow-[0_12px_40px_-30px_rgba(18,59,50,0.55)] backdrop-blur-xl'
          : 'bg-transparent'
      }`}
    >
      <nav aria-label="Primary" className="container-x flex h-20 items-center justify-between gap-6">
        <a
          href="#home"
          className="rounded-xl focus-visible:outline-offset-4"
          aria-label="TripMate Bangladesh — home"
          onClick={() => setOpen(false)}
        >
          <Logo dark={solid} />
        </a>

        <div className="hidden items-center gap-7 lg:flex">
          {links.map((link) => {
            const isActive = active === link.id
            return (
              <a
                key={link.id}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={`relative rounded-md py-2 text-[13.5px] font-semibold tracking-[-0.01em] transition-colors duration-200 ${
                  isActive
                    ? solid
                      ? 'text-ink'
                      : 'text-cream'
                    : solid
                      ? 'text-muted hover:text-ink'
                      : 'text-cream/65 hover:text-cream'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-lime transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            )
          })}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className={`rounded-full px-3 py-2 text-[13.5px] font-semibold transition-colors ${
              solid ? 'text-muted hover:text-ink' : 'text-cream/75 hover:text-cream'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="btn btn-lime btn-sm group"
          >
            Sign Up
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          className={`grid h-11 w-11 place-items-center rounded-full ring-1 transition-colors lg:hidden ${
            solid
              ? 'bg-cream text-ink ring-line'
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
              className="fixed inset-x-0 top-20 z-50 max-h-[calc(100vh-5rem)] overflow-y-auto border-b border-line bg-cream px-5 pt-4 pb-8 shadow-[0_30px_60px_-30px_rgba(18,59,50,0.4)] lg:hidden"
            >
              <div className="mx-auto max-w-lg">
                <div className="flex flex-col">
                  {links.map((link, index) => (
                    <motion.a
                      key={link.id}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.25,
                        delay: reduceMotion ? 0 : index * 0.04,
                      }}
                      className={`flex items-center justify-between border-b border-line/80 py-4 text-[17px] font-bold tracking-[-0.02em] ${
                        active === link.id ? 'text-forest' : 'text-ink'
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
                    </motion.a>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleAuth('login')}
                    className="btn btn-light w-full"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAuth('signup')}
                    className="btn btn-lime w-full"
                  >
                    Sign Up
                  </button>
                </div>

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
