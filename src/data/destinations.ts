export type Destination = {
  id: string
  name: string
  category: string
  description: string
  image: string
  imageAlt: string
  location: string
  bestTime: string
  startingFrom: number
  perPersonPerNight: number
  transportFromDhaka: number
  highlights: string[]
  featured: boolean
}

export const origins = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Khulna',
  'Barishal',
  'Rajshahi',
] as const

export const destinations: Destination[] = [
  {
    id: 'coxs-bazar',
    name: "Cox's Bazar",
    category: 'Beach',
    description: "Relax along the world's longest natural sea beach.",
    image: '/images/coxs-bazar-2026.webp',
    imageAlt:
      "A quiet rocky shoreline with waves rolling in near Cox's Bazar",
    location: 'Cox’s Bazar, Chattogram',
    bestTime: 'November – March',
    startingFrom: 3500,
    perPersonPerNight: 1800,
    transportFromDhaka: 1600,
    highlights: ['Long beach sunsets', 'Himchari waterfall', 'Inani beach', 'Seafood shacks'],
    featured: true,
  },
  {
    id: 'sylhet',
    name: 'Sylhet',
    category: 'Nature',
    description: 'Explore tea gardens, waterfalls, and green landscapes.',
    image: '/images/sylhet-2026.webp',
    imageAlt: 'Clear water, smooth stones, and green hills at Bichnakandi in Sylhet',
    location: 'Sylhet, Sylhet Division',
    bestTime: 'October – March',
    startingFrom: 2800,
    perPersonPerNight: 1500,
    transportFromDhaka: 900,
    highlights: ['Malnichora tea estate', 'Ratargul swamp forest', 'Bisnakandi', 'Tea garden walks'],
    featured: true,
  },
  {
    id: 'sajek-valley',
    name: 'Sajek Valley',
    category: 'Mountains',
    description: 'Experience the clouds and mountain scenery.',
    image: '/images/sajek-valley-2026.webp',
    imageAlt: 'Thatched hillside huts overlooking a sea of clouds in Sajek Valley',
    location: 'Sajek Valley, Rangamati',
    bestTime: 'June – September · November – February',
    startingFrom: 3800,
    perPersonPerNight: 2000,
    transportFromDhaka: 1400,
    highlights: ['Konglak Hill', 'Cloudy mornings', 'Sunset viewpoints', 'Indigenous villages'],
    featured: true,
  },
  {
    id: 'bandarban',
    name: 'Bandarban',
    category: 'Adventure',
    description: 'Discover hills, waterfalls, and indigenous culture.',
    image: '/images/bandarban.webp',
    imageAlt: 'Layered blue-green hills stretching to the horizon in Nilgiri, Bandarban',
    location: 'Bandarban Hill District',
    bestTime: 'November – March',
    startingFrom: 3600,
    perPersonPerNight: 1900,
    transportFromDhaka: 1500,
    highlights: ['Nilgiri hills', 'Boga Lake', 'Chimbuk Road', 'Marma culture'],
    featured: true,
  },
  {
    id: 'saint-martin',
    name: 'Saint Martin',
    category: 'Island',
    description: 'Experience island life and blue waters.',
    image: '/images/saint-martin.webp',
    imageAlt: 'Traditional wooden boats floating on clear blue water near Saint Martin Island',
    location: 'Saint Martin’s Island, Teknaf',
    bestTime: 'November – March',
    startingFrom: 4200,
    perPersonPerNight: 2400,
    transportFromDhaka: 1900,
    highlights: ['Coral island beaches', 'Boat rides', 'Fresh coconuts', 'Sunset at the jetty'],
    featured: true,
  },
  {
    id: 'kuakata',
    name: 'Kuakata',
    category: 'Beach',
    description: 'Enjoy the beauty of sunrise and sunset over the sea.',
    image: '/images/kuakata-2026.webp',
    imageAlt: 'A traveller watching the sunset from a rocky beach at Kuakata',
    location: 'Kuakata, Patuakhali',
    bestTime: 'November – February',
    startingFrom: 2900,
    perPersonPerNight: 1400,
    transportFromDhaka: 1200,
    highlights: ['Sunrise and sunset views', 'Kuakata sea beach', 'Fatrar Chor', 'Local fish curries'],
    featured: true,
  },
  {
    id: 'sundarbans',
    name: 'Sundarbans',
    category: 'Wildlife',
    description: 'Cruise mangrove creeks and look for wildlife in the world’s largest mangrove forest.',
    image: '/images/sundarbans-2026.webp',
    imageAlt: 'Traditional wooden boats resting in a quiet mangrove creek in the Sundarbans',
    location: 'Sundarbans, Khulna',
    bestTime: 'November – February',
    startingFrom: 4500,
    perPersonPerNight: 2200,
    transportFromDhaka: 1500,
    highlights: ['Mangrove creeks', 'Wildlife spotting', 'Karamjal', 'Boat safaris'],
    featured: true,
  },
  {
    id: 'tanguar-haor',
    name: 'Tanguar Haor',
    category: 'Wetlands',
    description: 'Drift through quiet wetlands and island villages.',
    image: '/images/tanguar.webp',
    imageAlt: 'A traditional houseboat crossing calm water at Tanguar Haor, Bangladesh',
    location: 'Tanguar Haor, Sunamganj',
    bestTime: 'June – September · November – February',
    startingFrom: 3200,
    perPersonPerNight: 1700,
    transportFromDhaka: 1100,
    highlights: ['Houseboat stays', 'Watchtower sunsets', 'Migratory birds', 'Haor village life'],
    featured: false,
  },
  {
    id: 'old-dhaka',
    name: 'Old Dhaka',
    category: 'Heritage',
    description: 'Follow rickshaw bells, old lanes, and legendary food.',
    image: '/images/old-dhaka.webp',
    imageAlt: 'A row of colourful cycle rickshaws parked on a street in Old Dhaka',
    location: 'Old Dhaka, Dhaka',
    bestTime: 'November – February',
    startingFrom: 1500,
    perPersonPerNight: 1100,
    transportFromDhaka: 300,
    highlights: ['Ahsan Manzil', 'Buriganga riverfront', 'Bakarkhani & biryani', 'Heritage lanes'],
    featured: false,
  },
]

export const destinationNames = destinations.map((destination) => destination.name)

export function findDestination(name: string) {
  return destinations.find((destination) => destination.name === name)
}
