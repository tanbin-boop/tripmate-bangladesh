import type { ReactNode } from 'react'

type MarqueeProps = {
  children: ReactNode
  reverse?: boolean
  slow?: boolean
  className?: string
  pauseOnHover?: boolean
}

export function Marquee({
  children,
  reverse = false,
  slow = false,
  className = '',
  pauseOnHover = true,
}: MarqueeProps) {
  const animation = slow
    ? 'animate-marquee-slow'
    : reverse
      ? 'animate-marquee-reverse'
      : 'animate-marquee'

  return (
    <div className={`group overflow-hidden marquee-mask ${className}`}>
      <div
        className={`flex w-max ${animation} ${
          pauseOnHover ? 'group-hover:[animation-play-state:paused]' : ''
        }`}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  )
}
