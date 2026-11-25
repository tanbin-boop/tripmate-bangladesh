export type Testimonial = {
  id: string
  initials: string
  name: string
  travelType: string
  quote: string
}

export const testimonials: Testimonial[] = [
  {
    id: 'samiha',
    initials: 'SA',
    name: 'Samiha A.',
    travelType: 'University student · Dhaka',
    quote:
      "I had a number in mind for Cox's Bazar and TripMate showed me exactly where it would go — transport, stay, food, everything. It made the decision feel simple.",
  },
  {
    id: 'rafi',
    initials: 'RH',
    name: 'Rafi H.',
    travelType: 'Friends trip · Chattogram',
    quote:
      'Planning a four-person Sajek trip used to mean endless group chats. Having one shared estimate made it so much easier to agree on a plan.',
  },
  {
    id: 'nusrat',
    initials: 'NM',
    name: 'Nusrat M.',
    travelType: 'Couple’s getaway · Sylhet',
    quote:
      "The budget view is the part I keep coming back to. I can move one number and instantly see what's left for the fun parts of the trip.",
  },
]
