import type { ImgHTMLAttributes } from 'react'

type PhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt'> & {
  alt: string
}

export function Photo({ alt, loading = 'lazy', decoding = 'async', onError, ...props }: PhotoProps) {
  return (
    <img
      {...props}
      alt={alt}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        event.currentTarget.style.opacity = '0'
        onError?.(event)
      }}
    />
  )
}
