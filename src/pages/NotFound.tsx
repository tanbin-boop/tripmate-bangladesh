import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/language'
import { usePageMeta } from '../hooks/usePageMeta'

export function NotFound() {
  const { t } = useLanguage()
  usePageMeta({ title: t('nf.metaTitle'), noindex: true })

  return (
    <section className="bg-canvas pt-32 pb-24 md:pt-40 md:pb-32">
      <div className="container-x">
        <div className="mx-auto max-w-xl text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lime-soft text-brand">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-6 text-[11px] font-bold tracking-[0.22em] text-accent uppercase">
            {t('nf.eyebrow')}
          </p>
          <h1 className="mt-3 text-[clamp(2rem,5vw,3.2rem)] leading-[1.02] font-extrabold tracking-[-0.045em]">
            {t('nf.titleStart')} <span className="serif-accent text-accent">{t('nf.titleAccent')}</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            {t('nf.body')}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/" className="btn btn-dark">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t('ph.backHome')}
            </Link>
            <Link to="/plan-trip" className="btn btn-light">
              {t('nav.planTrip')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
