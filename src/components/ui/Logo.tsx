import { Compass } from 'lucide-react'

type LogoProps = {
  dark?: boolean
  className?: string
}

export function Logo({ dark = false, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-lime text-forest shadow-[inset_0_-2px_0_rgba(18,59,50,0.16)]">
        <Compass className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
      </span>
      <span className="leading-none">
        <span
          className={`block text-[17px] font-extrabold tracking-[-0.035em] ${
            dark ? 'text-ink' : 'text-cream'
          }`}
        >
          TripMate
        </span>
        <span
          className={`mt-1 block text-[8px] font-bold uppercase tracking-[0.3em] ${
            dark ? 'text-muted' : 'text-cream/55'
          }`}
        >
          Bangladesh
        </span>
      </span>
    </span>
  )
}
