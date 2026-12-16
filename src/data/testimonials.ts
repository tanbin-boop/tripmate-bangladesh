export type Testimonial = {
  id: string
  initials: string
  name: string
  travelType: string
  quote: string
  bnTravelType?: string
  bnQuote?: string
}

export const testimonials: Testimonial[] = [
  {
    id: 'samiha',
    initials: 'SA',
    name: 'Samiha A.',
    travelType: 'University student · Dhaka',
    quote:
      "I had a number in mind for Cox's Bazar and TripMate showed me exactly where it would go — transport, stay, food, everything. It made the decision feel simple.",
    bnTravelType: 'বিশ্ববিদ্যালয় শিক্ষার্থী · ঢাকা',
    bnQuote:
      'কক্সবাজারের জন্য আমার মনে একটা সংখ্যা ছিল, আর TripMate ঠিক দেখিয়ে দিয়েছে সেটা কোথায় যাবে — পরিবহন, থাকা, খাওয়া, সবকিছু। সিদ্ধান্তটা সহজ হয়ে গেল।',
  },
  {
    id: 'rafi',
    initials: 'RH',
    name: 'Rafi H.',
    travelType: 'Friends trip · Chattogram',
    quote:
      'Planning a four-person Sajek trip used to mean endless group chats. Having one shared estimate made it so much easier to agree on a plan.',
    bnTravelType: 'বন্ধুদের ভ্রমণ · চট্টগ্রাম',
    bnQuote:
      'চারজনের সাজেক ভ্রমণের পরিকল্পনা মানে আগে অশেষ গ্রুপ চ্যাট হতো। একটা শেয়ার করা হিসাব থাকায় একমত হওয়া অনেক সহজ হয়েছে।',
  },
  {
    id: 'nusrat',
    initials: 'NM',
    name: 'Nusrat M.',
    travelType: 'Couple’s getaway · Sylhet',
    quote:
      "The budget view is the part I keep coming back to. I can move one number and instantly see what's left for the fun parts of the trip.",
    bnTravelType: 'দম্পতির ছুটি · সিলেট',
    bnQuote:
      'বাজেট ভিউটাই আমি বারবার ফিরে আসি। একটা সংখ্যা নাড়ালেই সাথে সাথে দেখা যায় ভ্রমণের মজার অংশগুলোর জন্য কত বাকি আছে।',
  },
]
