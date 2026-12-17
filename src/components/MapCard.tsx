import { useEffect, useMemo, useRef, useState } from 'react'
import type { MapPin } from '../data/destinationCoords'
import { useLanguage } from '../context/language'

const PIN_HTML =
  '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#B9E769;border:3px solid #123B32;box-shadow:0 2px 8px rgba(0,0,0,.35)"></span>'

export function MapCard({ pins, label }: { pins: MapPin[]; label?: string }) {
  const { t } = useLanguage()
  const containerRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const pinsJson = useMemo(() => JSON.stringify(pins), [pins])

  useEffect(() => {
    let cancelled = false
    let map: import('leaflet').Map | null = null

    const currentPins = JSON.parse(pinsJson) as MapPin[]
    if (currentPins.length === 0) return

    void (async () => {
      const leafletModule = await import('leaflet')
      await import('leaflet/dist/leaflet.css')
      if (cancelled || !containerRef.current) return

      const L = leafletModule.default
      map = L.map(containerRef.current, { scrollWheelZoom: false })
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)

      const icon = L.divIcon({
        className: '',
        html: PIN_HTML,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      })

      const latLngs = currentPins.map((pin) => {
        // Pin labels are content data; bind as text so a label can never inject markup.
        const popup = document.createElement('span')
        popup.textContent = pin.label
        L.marker([pin.lat, pin.lng], { icon })
          .addTo(map as import('leaflet').Map)
          .bindPopup(popup)
        return [pin.lat, pin.lng] as [number, number]
      })

      if (latLngs.length === 1 && latLngs[0]) {
        map.setView(latLngs[0], 11)
      } else if (latLngs.length > 1) {
        map.fitBounds(L.latLngBounds(latLngs), { padding: [32, 32], maxZoom: 12 })
      }
    })().catch(() => {
      // Maps are progressive enhancement — show a fallback instead of a blank box.
      if (!cancelled) setFailed(true)
    })

    return () => {
      cancelled = true
      map?.remove()
    }
  }, [pinsJson])

  if (pins.length === 0) return null

  if (failed) {
    return (
      <div
        role="img"
        aria-label={label ?? t('map.defaultLabel')}
        className="grid h-72 w-full place-items-center rounded-2xl bg-canvas text-[13px] text-muted"
      >
        {t('map.unavailable')}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={label ?? t('map.defaultLabel')}
      className="h-72 w-full overflow-hidden rounded-2xl"
    />
  )
}
