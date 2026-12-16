import type { ReactNode } from 'react'

type SectionHeadingProps = {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  invert?: boolean
  headingId?: string
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  invert = false,
  headingId,
  className = '',
}: SectionHeadingProps) {
  const centered = align === 'center'

  return (
    <div
      className={`${centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} ${className}`}
    >
      <div className={`flex items-center gap-3 ${centered ? 'justify-center' : ''}`}>
        <span
          aria-hidden="true"
          className={`h-px w-6 ${invert ? 'bg-lime/50' : 'bg-pine/40'}`}
        />
        <span className={`eyebrow ${invert ? 'text-lime' : 'text-accent'}`}>{eyebrow}</span>
      </div>
      <h2
        id={headingId}
        className={`mt-4 text-[clamp(2rem,3.9vw,3.25rem)] leading-[1.04] font-extrabold tracking-[-0.04em] ${
          invert ? 'text-cream' : 'text-ink'
        }`}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={`mt-4 text-[15px] leading-relaxed md:text-base ${
            invert ? 'text-cream/70' : 'text-muted'
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
