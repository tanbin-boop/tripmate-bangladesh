import { ArrowRight, ArrowUp, ArrowUpRight, Info, MapPin } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/language'
import { Logo } from './ui/Logo'
import { Modal } from './ui/Modal'
import { useToast } from './ui/toast'

const socials = [
  { label: 'Instagram', short: 'IG' },
  { label: 'Facebook', short: 'FB' },
  { label: 'YouTube', short: 'YT' },
  { label: 'LinkedIn', short: 'IN' },
]

const credits = [
  {
    title: "Cox's Bazar aerial + newsletter coast",
    author: 'Wasiul Bahar',
    license: 'CC BY-SA 4.0',
    href: "https://commons.wikimedia.org/wiki/File:Cox%27s_Bajar_Sea_Beach_22.jpg",
    licenseHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: "Cox's Bazar destination card",
    author: 'Md Faysal Ahmed / Pixabay',
    license: 'CC0',
    href: "https://commons.wikimedia.org/wiki/File:Cox%27s_Bazar_beach_(3991311).jpg",
    licenseHref: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    title: 'Sylhet tea garden',
    author: 'IqbalHossain',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Malnichora_Tea_Garden_at_Sylhet_04.jpg',
    licenseHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Sajek Valley',
    author: 'G.B. G.Son',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:On_the_Heart_of_the_Serene_Land.jpg',
    licenseHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Bandarban / Nilgiri',
    author: 'Tanvir Rahat',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Nilgiri,_Bandarban,_Bangladesh.jpg',
    licenseHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Saint Martin Island',
    author: 'Tanvir Rahat',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Scenic_view_of_Saint_Martin_Island,_Bangladesh_2.jpg',
    licenseHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Kuakata sunrise',
    author: 'Yahya',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Sunsets_at_Kuakata_Sea_Beach.jpg',
    licenseHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Tanguar Haor houseboat',
    author: 'Ahnaf Tahmid Manan',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Tanguar_Haor_Houseboat.jpg',
    licenseHref: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Old Dhaka rickshaws',
    author: 'Nasir Khan Saikat',
    license: 'CC BY-SA 2.0',
    href: 'https://commons.wikimedia.org/wiki/File:Rickshaw_Parking_at_Dhaka_(9601873282).jpg',
    licenseHref: 'https://creativecommons.org/licenses/by-sa/2.0/',
  },
  {
    title: 'Friends on the trail',
    author: 'Unsplash contributor',
    license: 'Unsplash License',
    href: 'https://unsplash.com/',
    licenseHref: 'https://unsplash.com/license',
  },
]

export function Footer() {
  const [creditsOpen, setCreditsOpen] = useState(false)
  const { notify } = useToast()
  const { t } = useLanguage()

  const exploreLinks = [
    { label: t('footer.allDestinations'), to: '/destinations' },
    { label: t('footer.findGuide'), to: '/guides' },
    { label: t('footer.beachDestinations'), to: '/destinations?category=Beach' },
    { label: t('footer.mountainDestinations'), to: '/destinations?category=Mountains' },
    { label: t('footer.budgetTrips'), to: '/budget-planner' },
  ]

  const planLinks = [
    { label: t('footer.planMyTrip'), to: '/plan-trip' },
    { label: t('footer.budgetPlanner'), to: '/budget-planner' },
    { label: t('footer.aiAssistant'), to: '/#features' },
    { label: t('footer.becomeGuide'), to: '/guide/apply' },
  ]

  function placeholder(label: string) {
    notify(`${label} is not live in this frontend preview yet.`)
  }

  return (
    <footer id="about" className="relative overflow-hidden bg-forest-deep text-cream">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-[-8%] h-80 w-80 rounded-full bg-lime/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="noise pointer-events-none absolute inset-0 opacity-[0.035]"
      />

      <div className="container-x relative">
        <div className="grid gap-10 border-b border-white/10 py-14 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:py-20">
          <div>
            <Link
              to="/"
              aria-label="TripMate Bangladesh — back to top"
              className="inline-flex rounded-xl focus-visible:outline-offset-4"
            >
              <Logo />
            </Link>
            <p className="mt-5 max-w-lg text-[13.5px] leading-relaxed text-cream/70">
              A clearer way to plan Bangladesh — routes, stays, food, activities, and budgets
              in one place. Accounts and saved destinations are live; bookings and live prices
              are not available yet.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10.5px] font-semibold text-cream/60">
                <MapPin className="h-3 w-3 text-lime" aria-hidden="true" />
                Dhaka, Bangladesh
              </span>
              <button
                type="button"
                onClick={() => placeholder('The contact email')}
                className="text-[10.5px] font-semibold text-cream/70 transition hover:text-cream"
              >
                hello@tripmate.com.bd
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2">
              {socials.map((social) => (
                <button
                  key={social.label}
                  type="button"
                  onClick={() => placeholder(social.label)}
                  aria-label={`${social.label} — not live in this preview`}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/12 bg-white/5 text-2xs font-bold tracking-[0.06em] text-cream/70 transition hover:border-lime/40 hover:bg-lime hover:text-on-lime"
                >
                  {social.short}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-5">
            <span className="eyebrow text-lime">Start somewhere</span>
            <p className="mt-3 text-[18px] leading-snug font-extrabold tracking-[-0.03em]">
              Pick a destination.
              <br />
              We’ll help with the rest.
            </p>
            <Link to="/plan-trip" className="btn btn-lime btn-sm group mt-5 w-full">
              Plan a trip
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        <div className="grid gap-10 py-12 sm:grid-cols-3 lg:gap-8">
          <div>
            <h2 className="text-[10px] font-bold tracking-[0.18em] text-cream/65 uppercase">
              {t('footer.explore')}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {exploreLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-bold tracking-[0.18em] text-cream/65 uppercase">
              {t('footer.plan')}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {planLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => placeholder('The travel guide')}
                  className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                >
                  {t('footer.travelGuide')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-bold tracking-[0.18em] text-cream/65 uppercase">
              {t('footer.company')}
            </h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link
                  to="/about"
                  className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                >
                  {t('nav.aboutUs')}
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                >
                  {t('footer.contact')}
                </Link>
              </li>
              <li>
                <Link
                  to="/#faq"
                  className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                >
                  {t('footer.faqs')}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => placeholder('The privacy policy')}
                  className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                >
                  {t('footer.privacy')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => placeholder('The terms of service')}
                  className="text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                >
                  {t('footer.terms')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCreditsOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-cream/60 transition hover:text-lime"
                >
                  <Info className="h-3 w-3" aria-hidden="true" />
                  {t('footer.credits')}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/10 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10.5px] font-medium text-cream/65">
            {t('footer.copyright')}
          </p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-2xs font-bold tracking-[0.13em] text-cream/65 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-lime/70" aria-hidden="true" />
              Preview build
            </span>
            <button
              type="button"
              onClick={() => {
                const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
                window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
              }}
              className="group inline-flex items-center gap-1.5 text-[10.5px] font-bold text-cream/75 transition hover:text-lime"
            >
              Back to top
              <span className="grid h-6 w-6 place-items-center rounded-full border border-white/12 transition group-hover:border-lime/40">
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={creditsOpen}
        onClose={() => setCreditsOpen(false)}
        title="Photography credits"
        description="Bangladesh photography comes from Wikimedia Commons and Unsplash, used under the licenses below. Images have been cropped for layout."
      >
        <ul className="divide-y divide-line">
          {credits.map((credit) => (
            <li key={credit.title} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[12px] font-bold text-ink">{credit.title}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {credit.author} ·{' '}
                    <a
                      href={credit.licenseHref}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-accent underline decoration-pine/30 underline-offset-2 hover:text-brand"
                    >
                      {credit.license}
                    </a>
                  </p>
                </div>
                <a
                  href={credit.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`View source for ${credit.title}`}
                  className="mt-0.5 shrink-0 text-muted transition hover:text-brand"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-xl bg-canvas p-3 text-[10px] leading-relaxed text-muted">
          CC BY-SA images require attribution and share-alike terms. This preview uses cropped
          versions; the source pages contain the original files and full license details.
        </p>
      </Modal>
    </footer>
  )
}
