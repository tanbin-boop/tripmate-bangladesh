import { Construction } from 'lucide-react'
import { usePageMeta } from '../../hooks/usePageMeta'

type PortalPlaceholderPageProps = {
  title: string
  description: string
  phase: string
  bullets: string[]
}

export function PortalPlaceholderPage({
  title,
  description,
  phase,
  bullets,
}: PortalPlaceholderPageProps) {
  usePageMeta({ title, description, noindex: true })

  return (
    <div className="mx-auto max-w-4xl">
      <span className="eyebrow inline-flex items-center gap-2.5 text-pine">
        <span
          className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25"
          aria-hidden="true"
        />
        Portal section
      </span>
      <h1 className="mt-3 text-[clamp(1.8rem,3.5vw,2.7rem)] leading-[1.03] font-extrabold tracking-[-0.045em]">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">{description}</p>

      <div className="mt-7 rounded-[1.5rem] border border-line bg-white p-6 shadow-card sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-lime-soft px-3 py-1.5 text-[9.5px] font-bold tracking-[0.14em] text-forest uppercase">
          <Construction className="h-3.5 w-3.5" aria-hidden="true" />
          {phase}
        </span>
        <p className="mt-4 text-[13.5px] leading-relaxed text-ink/80">
          This section is scaffolded inside the portal so navigation and access control are ready.
          The feature itself is intentionally not active yet and nothing here is presented as
          working.
        </p>
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-pine/40"
                aria-hidden="true"
              />
              <span className="text-[12.5px] leading-relaxed text-muted">{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
