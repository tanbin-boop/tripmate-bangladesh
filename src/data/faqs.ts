export type Faq = {
  question: string
  answer: string
}

export const faqs: Faq[] = [
  {
    question: 'What is TripMate?',
    answer:
      'TripMate is a travel planning platform built for Bangladesh. It brings destinations, transport options, stays, food stops, attractions, and estimated costs into one plan so you can see the whole trip before you go. This homepage is a frontend preview of the product.',
  },
  {
    question: 'Is TripMate free to use?',
    answer:
      'Planning on TripMate is free, and you do not need an account to try the planner on this page. In the full product, some partner services such as bookings may have their own fees, but those would always be shown before you confirm anything.',
  },
  {
    question: 'How does the budget planner work?',
    answer:
      'You choose a total budget, and TripMate splits it across the main parts of a trip: transportation, accommodation, food, local transport, activities, and a small emergency reserve. The preview on this page uses sample proportions and sample prices to show the idea.',
  },
  {
    question: 'Are transportation and hotel prices live?',
    answer:
      'No. Every price on this homepage is an illustrative estimate based on sample data. Live transport and hotel integrations are planned for a later stage. We label estimates clearly so you always know what is sample data.',
  },
  {
    question: 'Can I plan a group trip?',
    answer:
      'Yes. Use the traveller counter in the trip planner to plan for up to 12 people. The estimate is calculated per person, so you can see both the total cost and what each traveller would pay.',
  },
  {
    question: 'Can I modify my itinerary?',
    answer:
      'In the full product, yes — you will be able to add days, swap activities, change your stay, and rebalance the budget. This preview shows a sample itinerary so you can see how the experience is intended to work.',
  },
  {
    question: 'Does TripMate book tickets and hotels directly?',
    answer:
      'Not yet. This version does not process bookings or payments. The goal is to help you plan and compare first, then connect you to trusted booking partners when those integrations are ready.',
  },
]
