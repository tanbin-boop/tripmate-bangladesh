import { useEffect } from 'react'

type PageMetaOptions = {
  title: string
  description?: string
  path?: string
  image?: string
  type?: 'website' | 'article'
  noindex?: boolean
}

const SITE_NAME = 'TripMate Bangladesh'
const DEFAULT_DESCRIPTION =
  "Plan trips across Bangladesh, estimate costs in taka, and save itineraries that fit your budget. Explore Cox's Bazar, Sylhet, Sajek, Bandarban, Saint Martin and more."
const DEFAULT_IMAGE = '/images/coxs-bazar-2026.jpg'

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)

  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }

  element.setAttribute('content', content)
}

function setCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')

  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }

  link.href = href
}

function absoluteUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path
  const base = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export function usePageMeta({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image = DEFAULT_IMAGE,
  type = 'website',
  noindex = false,
}: PageMetaOptions) {
  useEffect(() => {
    const routePath = path ?? window.location.pathname
    const url = absoluteUrl(routePath)
    const imageUrl = absoluteUrl(image)
    const pageTitle = title.includes(SITE_NAME) ? title : `${title} · ${SITE_NAME}`

    document.title = pageTitle
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
    setMeta('property', 'og:title', pageTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', imageUrl)
    setMeta('property', 'og:site_name', SITE_NAME)
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', pageTitle)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', imageUrl)
    setCanonical(url)
  }, [title, description, path, image, type, noindex])
}
