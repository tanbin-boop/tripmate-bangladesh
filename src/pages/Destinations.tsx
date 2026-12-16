import { DestinationBrowser } from '../components/destinations/DestinationBrowser'
import { useLanguage } from '../context/language'
import { Reveal } from '../components/ui/Reveal'
import { usePageMeta } from '../hooks/usePageMeta'

export function Destinations() {
  const { t } = useLanguage()
  usePageMeta({
    title: t('dest.metaTitle'),
    description: t('dest.metaDesc'),
    path: '/destinations',
  })

  return (
    <section className="bg-canvas pt-32 pb-20 md:pt-36 md:pb-28">
      <div className="container-x">
        <Reveal>
          <span className="eyebrow inline-flex items-center gap-2.5 text-accent">
            <span
              className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
              aria-hidden="true"
            />
            {t('dest.metaTitle')}
          </span>
          <h1 className="mt-4 max-w-3xl text-[clamp(2rem,4vw,3.1rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
            {t('dest.titleStart')} <span className="serif-accent text-accent">{t('dest.titleAccent')}</span>
          </h1>
          <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
            {t('dest.intro')}
          </p>
        </Reveal>

        <DestinationBrowser />
      </div>
    </section>
  )
}
