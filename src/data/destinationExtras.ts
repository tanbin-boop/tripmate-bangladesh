export type Place = {
  name: string
  description: string
  category: string
}

export type DestinationExtras = {
  attractions: Place[]
  restaurants: Place[]
}

const extras: Record<string, DestinationExtras> = {
  'coxs-bazar': {
    attractions: [
      {
        name: 'Himchari Waterfall',
        description: 'A short hill walk to a waterfall and coastal viewpoints.',
        category: 'Nature',
      },
      {
        name: 'Inani Beach',
        description: 'Quieter sand and clear water south of the main beach.',
        category: 'Beach',
      },
      {
        name: 'Laboni Beach',
        description: 'The main strip for sunsets, snacks, and people-watching.',
        category: 'Beach',
      },
    ],
    restaurants: [
      {
        name: 'Jhaubon Restaurant',
        description: 'Local seafood and rice in a relaxed beachside setting.',
        category: 'Seafood',
      },
      {
        name: 'Mermaid Beach Restaurant',
        description: 'Simple Bangladeshi meals near the main beach.',
        category: 'Local',
      },
    ],
  },
  sylhet: {
    attractions: [
      {
        name: 'Ratargul Swamp Forest',
        description: 'A freshwater swamp forest best explored by boat.',
        category: 'Nature',
      },
      {
        name: 'Bisnakandi',
        description: 'A rocky stream at the foot of green hills.',
        category: 'Nature',
      },
      {
        name: 'Malnichora Tea Estate',
        description: 'Tea garden walks and estate views close to the city.',
        category: 'Heritage',
      },
    ],
    restaurants: [
      {
        name: 'Pansi Restaurant',
        description: 'Traditional Sylheti thali and local favourites.',
        category: 'Local',
      },
      {
        name: 'Pach Bhai Restaurant',
        description: 'A long-running spot for hearty Bangladeshi meals.',
        category: 'Local',
      },
    ],
  },
  'sajek-valley': {
    attractions: [
      {
        name: 'Konglak Hill',
        description: 'A short hike with wide valley and border views.',
        category: 'Mountains',
      },
      {
        name: 'Sajek Helipad',
        description: 'The classic sunset viewpoint above the clouds.',
        category: 'Mountains',
      },
      {
        name: 'Ruilui Para',
        description: 'An indigenous village walk with local food and crafts.',
        category: 'Culture',
      },
    ],
    restaurants: [
      {
        name: 'Sajek Cottage Restaurant',
        description: 'Simple meals with a mountain view.',
        category: 'Local',
      },
      {
        name: 'Meghla Restaurant',
        description: 'Local dishes and tea for chilly mornings.',
        category: 'Local',
      },
    ],
  },
  bandarban: {
    attractions: [
      {
        name: 'Nilgiri',
        description: 'A hilltop viewpoint with layered blue-green ridges.',
        category: 'Mountains',
      },
      {
        name: 'Boga Lake',
        description: 'A highland lake reached by a winding hill road.',
        category: 'Nature',
      },
      {
        name: 'Chimbuk Road',
        description: 'A scenic drive through hills and villages.',
        category: 'Adventure',
      },
    ],
    restaurants: [
      {
        name: 'Meghna Restaurant',
        description: 'Bangladeshi meals in the town centre.',
        category: 'Local',
      },
      {
        name: 'Hill View Restaurant',
        description: 'Local dishes with a relaxed hill-town feel.',
        category: 'Local',
      },
    ],
  },
  'saint-martin': {
    attractions: [
      {
        name: 'Chera Dwip',
        description: 'A narrow island strip reachable by boat at low tide.',
        category: 'Island',
      },
      {
        name: 'West Beach',
        description: 'Calm water, soft sand, and clear sunsets.',
        category: 'Beach',
      },
      {
        name: 'Saint Martin Jetty',
        description: 'Boats, coconuts, and the island’s slow pace.',
        category: 'Island',
      },
    ],
    restaurants: [
      {
        name: 'Blue Marine',
        description: 'Fresh seafood and rice near the beach.',
        category: 'Seafood',
      },
      {
        name: 'Coral View',
        description: 'Simple local meals and breakfast.',
        category: 'Local',
      },
    ],
  },
  kuakata: {
    attractions: [
      {
        name: 'Kuakata Sea Beach',
        description: 'One beach for both sunrise and sunset.',
        category: 'Beach',
      },
      {
        name: 'Fatrar Chor',
        description: 'A mangrove forest best visited by boat.',
        category: 'Nature',
      },
      {
        name: 'Lebur Chor',
        description: 'A quieter stretch of sand away from the main crowd.',
        category: 'Beach',
      },
    ],
    restaurants: [
      {
        name: 'Kuakata Inn',
        description: 'Bangladeshi meals close to the beach road.',
        category: 'Local',
      },
      {
        name: 'Rongdhonu',
        description: 'Seafood and local dishes with a relaxed setting.',
        category: 'Seafood',
      },
    ],
  },
  sundarbans: {
    attractions: [
      {
        name: 'Karamjal Wildlife Centre',
        description: 'A mangrove interpretation centre and short wildlife walk.',
        category: 'Wildlife',
      },
      {
        name: 'Harbaria Eco Park',
        description: 'A forested stop with watchtowers and creek views.',
        category: 'Nature',
      },
      {
        name: 'Mangrove creek safari',
        description: 'A slow boat ride through narrow waterways and sundari trees.',
        category: 'Wildlife',
      },
    ],
    restaurants: [
      {
        name: 'Karamjal Restaurant',
        description: 'Simple local meals near the wildlife centre.',
        category: 'Local',
      },
      {
        name: 'Boat kitchen',
        description: 'Fresh meals prepared aboard multi-day mangrove cruises.',
        category: 'Local',
      },
    ],
  },
  'tanguar-haor': {
    attractions: [
      {
        name: 'Tanguar Haor Watchtower',
        description: 'Wetland views across water and island villages.',
        category: 'Wetlands',
      },
      {
        name: 'Tekerghat',
        description: 'The main boat launch for haor trips.',
        category: 'Wetlands',
      },
      {
        name: 'Birdwatching spots',
        description: 'Migratory birds gather here in the winter months.',
        category: 'Nature',
      },
    ],
    restaurants: [
      {
        name: 'Haor View Restaurant',
        description: 'Local fish and rice near the water.',
        category: 'Local',
      },
      {
        name: 'Boat Kitchen',
        description: 'Meals prepared on houseboat trips.',
        category: 'Local',
      },
    ],
  },
  'old-dhaka': {
    attractions: [
      {
        name: 'Ahsan Manzil',
        description: 'The pink palace museum on the Buriganga riverfront.',
        category: 'Heritage',
      },
      {
        name: 'Lalbagh Fort',
        description: 'A Mughal fort with gardens and a small museum.',
        category: 'Heritage',
      },
      {
        name: 'Buriganga riverfront',
        description: 'Boats, traders, and the old city’s working river.',
        category: 'Culture',
      },
    ],
    restaurants: [
      {
        name: 'Haji Biriyani',
        description: 'A legendary Old Dhaka biryani stop.',
        category: 'Local',
      },
      {
        name: 'Nanna Biriyani',
        description: 'Old Dhaka-style biryani in a busy lane.',
        category: 'Local',
      },
    ],
  },
}

export function getDestinationExtras(slug: string): DestinationExtras {
  return extras[slug] ?? { attractions: [], restaurants: [] }
}
