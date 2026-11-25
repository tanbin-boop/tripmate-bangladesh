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
      <span
        className={`eyebrow inline-flex items-center gap-2.5 ${
          invert ? 'text-lime' : 'text-pine'
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-lime ring-2 ring-lime/25" aria-hidden="true" />
        {eyebrow}
      </span>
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
            invert ? 'text-cream/65' : 'text-muted'
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
