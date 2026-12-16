import { ArrowUpRight, MapPin } from 'lucide-react'
import { useLanguage } from '../context/language'
import type { TranslationKey } from '../lib/locales/en'
import { Photo } from './ui/Photo'
import { Reveal } from './ui/Reveal'
import { SectionHeading } from './ui/SectionHeading'
import { TiltCard } from './ui/TiltCard'

type Experience = {
  categoryKey: TranslationKey
  titleKey: TranslationKey
  destination: string
  descriptionKey: TranslationKey
  image: string
  imageAlt: string
  durationKey: TranslationKey
  featured?: boolean
  className: string
}

const experiences: Experience[] = [
  {
    categoryKey: 'exp.beachCategory',
    titleKey: 'exp.beachTitle',
    destination: 'Saint Martin',
    descriptionKey: 'exp.beachDescription',
    image: '/images/saint-martin.webp',
    imageAlt: 'Traditional wooden boats on clear blue water near Saint Martin Island',
    durationKey: 'exp.durationDays',
    featured: true,
    className: 'md:col-span-2 lg:col-span-6 lg:row-span-2',
  },
  {
    categoryKey: 'exp.mountainsCategory',
    titleKey: 'exp.mountainsTitle',
    destination: 'Sajek Valley',
    descriptionKey: 'exp.mountainsDescription',
    image: '/images/sajek-valley-2026.webp',
    imageAlt: 'Thatched hillside huts overlooking a sea of clouds in Sajek Valley',
    durationKey: 'exp.durationDays',
    className: 'lg:col-span-3',
  },
  {
    categoryKey: 'exp.cultureCategory',
    titleKey: 'exp.cultureTitle',
    destination: 'Old Dhaka',
    descriptionKey: 'exp.cultureDescription',
    image: '/images/old-dhaka.webp',
    imageAlt: 'Colourful cycle rickshaws parked in Old Dhaka',
    durationKey: 'exp.durationDay',
    className: 'lg:col-span-3',
  },
  {
    categoryKey: 'exp.natureCategory',
    titleKey: 'exp.natureTitle',
    destination: 'Tanguar Haor',
    descriptionKey: 'exp.natureDescription',
    image: '/images/tanguar.webp',
    imageAlt: 'A traditional boat crossing calm water at Tanguar Haor',
    durationKey: 'exp.durationDays',
    className: 'md:col-span-2 lg:col-span-6',
  },
]

type FeaturedExperiencesProps = {
  onSelect: (name: string) => void
}

export function FeaturedExperiences({ onSelect }: FeaturedExperiencesProps) {
  const { t } = useLanguage()

  return (
    <section
      id="experiences"
      className="section-y relative overflow-hidden bg-forest-deep text-cream"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-8%] h-72 w-72 rounded-full bg-lime/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="noise pointer-events-none absolute inset-0 opacity-[0.04]"
      />

      <div className="container-x relative">
        <Reveal blur>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              invert
              eyebrow={t('home.moodsEyebrow')}
              title={t('home.moodsTitle')}
              description={t('home.moodsDescription')}
            />
            <p className="hidden max-w-[13rem] text-right text-[11.5px] leading-relaxed font-medium text-cream/70 md:block">
              {t('home.moodsNote')}
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-3.5 md:grid-cols-2 lg:grid-cols-12 lg:grid-rows-2">
          {experiences.map((experience, index) => (
            <Reveal
              key={experience.destination}
              delay={(index % 3) * 0.05}
              className={`${experience.className} h-full`}
            >
              <TiltCard className="h-full rounded-[0.9rem]" max={5}>
                <button
                  type="button"
                  onClick={() => onSelect(experience.destination)}
                  aria-label={`Plan a ${t(experience.categoryKey).toLowerCase()} trip to ${experience.destination}`}
                  className={`group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[0.9rem] border border-white/10 p-5 text-left transition duration-500 hover:border-lime/35 focus-visible:outline-offset-4 sm:p-6 ${
                    experience.featured ? 'min-h-[380px] lg:min-h-[480px]' : 'min-h-[210px]'
                  }`}
                >
                <Photo
                  src={experience.image}
                  alt={experience.imageAlt}
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
                  width={1200}
                  height={900}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-forest-deep/92 via-forest-deep/25 to-forest-deep/15"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-forest-deep/25 via-transparent to-transparent"
                />

                <div className="relative flex items-start justify-between gap-3">
                  <span className="rounded-full bg-white/12 px-2.5 py-1 text-2xs font-bold tracking-[0.15em] text-cream uppercase ring-1 ring-white/20 backdrop-blur-sm">
                    {t(experience.categoryKey)}
                  </span>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-cream ring-1 ring-white/20 backdrop-blur-sm transition duration-300 group-hover:bg-lime group-hover:text-on-lime">
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>

                <div className="relative">
                  <span className="flex items-center gap-1.5 text-2xs font-bold tracking-[0.13em] text-cream/70 uppercase">
                    <MapPin className="h-2.5 w-2.5 text-lime" aria-hidden="true" />
                    {experience.destination}
                    <span aria-hidden="true" className="text-cream/65">
                      /
                    </span>
                    <span className="normal-case tracking-normal">{t(experience.durationKey)}</span>
                  </span>
                  <span
                    className={`mt-2 block font-extrabold tracking-[-0.04em] ${
                      experience.featured
                        ? 'text-[1.85rem] leading-[1.02] sm:text-[2.3rem]'
                        : 'text-xl leading-[1.08]'
                    }`}
                  >
                    {t(experience.titleKey)}
                  </span>
                  <span
                    className={`mt-2 block max-w-[27rem] text-cream/70 ${
                      experience.featured
                        ? 'text-[13px] leading-relaxed'
                        : 'line-clamp-2 text-[11.5px] leading-relaxed'
                    }`}
                  >
                    {t(experience.descriptionKey)}
                  </span>
                </div>
              </button>
              </TiltCard>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <p className="mt-6 text-center text-[11px] font-medium text-cream/65">
            Tap a card to open the planner with that destination.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
