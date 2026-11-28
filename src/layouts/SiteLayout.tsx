import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { AuthModal } from '../components/ui/AuthModal'
import { useAuthModal } from '../context/auth-modal'

function RouteScroll() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (hash) {
      const timer = window.setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        })
      }, 60)
      return () => window.clearTimeout(timer)
    }

    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, hash])

  return null
}

export function SiteLayout() {
  const { openAuth } = useAuthModal()

  return (
    <div className="min-h-screen overflow-x-clip bg-cream">
      <RouteScroll />
      <Navbar onOpenAuth={openAuth} />
      <main>
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center bg-cream pt-20">
              <span className="inline-flex items-center gap-3 text-[10px] font-bold tracking-[0.18em] text-muted uppercase">
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-pine"
                  aria-hidden="true"
                />
                Loading
              </span>
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <AuthModal />
    </div>
  )
}
