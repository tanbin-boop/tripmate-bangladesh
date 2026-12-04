import { useEffect, useRef } from 'react'
import type { ImgHTMLAttributes } from 'react'

type PhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt'> & {
  alt: string
}

export function Photo({ alt, loading = 'lazy', decoding = 'async', onError, ...props }: PhotoProps) {
  const imageRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const image = imageRef.current
    if (!image) return
    delete image.dataset.retry
    image.style.opacity = ''
  }, [props.src])

  return (
    <img
      {...props}
      ref={imageRef}
      alt={alt}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        const image = event.currentTarget

        if (!image.dataset.retry) {
          image.dataset.retry = '1'
          const url = new URL(image.src, window.location.href)
          url.searchParams.set('retry', '1')
          image.src = url.toString()
          return
        }

        image.style.opacity = '0'
        onError?.(event)
      }}
    />
  )
}
