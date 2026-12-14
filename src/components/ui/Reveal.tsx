import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

type RevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  blur?: boolean
  direction?: 'up' | 'down' | 'left' | 'right'
}

const EASE = [0.22, 1, 0.36, 1] as const

export function Reveal({
  children,
  className,
  delay = 0,
  y = 22,
  blur = false,
  direction = 'up',
}: RevealProps) {
  const reduceMotion = useReducedMotion()

  if (reduceMotion) {
    return <div className={className}>{children}</div>
  }

  const initial = {
    opacity: 0,
    y: direction === 'up' ? y : direction === 'down' ? -y : 0,
    x: direction === 'left' ? -y : direction === 'right' ? y : 0,
    filter: blur ? 'blur(12px)' : 'blur(0px)',
  }

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ opacity: 1, y: 0, x: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-60px 0px -60px 0px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}
