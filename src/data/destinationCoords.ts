// Approximate town/area centres per destination slug (hand-maintained).
// Add an entry whenever a new destination is created in Admin → Content.

export type MapPin = { lat: number; lng: number; label: string }

export const DESTINATION_COORDS: Record<string, { lat: number; lng: number }> = {
  bandarban: { lat: 22.1953, lng: 92.2184 },
  'coxs-bazar': { lat: 21.4415, lng: 92.0058 },
  kuakata: { lat: 21.4819, lng: 90.1221 },
  'old-dhaka': { lat: 23.7169, lng: 90.4142 },
  'saint-martin': { lat: 20.5977, lng: 92.3102 },
  'sajek-valley': { lat: 23.3833, lng: 92.303 },
  sundarbans: { lat: 21.9497, lng: 89.1833 },
  sylhet: { lat: 24.8949, lng: 91.8687 },
  'tanguar-haor': { lat: 25.0739, lng: 91.666 },
}

export function pinsForSlugs(items: Array<{ slug: string; name: string }>): MapPin[] {
  const pins: MapPin[] = []
  for (const item of items) {
    const coords = DESTINATION_COORDS[item.slug]
    if (coords) {
      pins.push({ lat: coords.lat, lng: coords.lng, label: item.name })
    }
  }
  return pins
}
