export type Faq = {
  question: string
  answer: string
  bnQuestion?: string
  bnAnswer?: string
}

export const faqs: Faq[] = [
  {
    question: 'What is TripMate?',
    answer:
      'TripMate is a travel planning platform built for Bangladesh. It brings destinations, transport options, stays, food stops, attractions, and estimated costs into one plan so you can see the whole trip before you go. This homepage is a frontend preview of the product.',
    bnQuestion: 'TripMate কী?',
    bnAnswer:
      'TripMate হলো বাংলাদেশের জন্য তৈরি ভ্রমণ পরিকল্পনা প্ল্যাটফর্ম। এটি গন্তব্য, পরিবহন, থাকা, খাবারের জায়গা, দর্শনীয় স্থান আর আনুমানিক খরচ এক পরিকল্পনায় আনে, যাতে যাওয়ার আগেই পুরো ভ্রমণ দেখতে পারেন। এই হোমপেজ পণ্যটির ফ্রন্টএন্ড প্রিভিউ।',
  },
  {
    question: 'Is TripMate free to use?',
    answer:
      'Planning on TripMate is free, and you do not need an account to try the planner on this page. In the full product, some partner services such as bookings may have their own fees, but those would always be shown before you confirm anything.',
    bnQuestion: 'TripMate কি ফ্রি?',
    bnAnswer:
      'TripMate-এ পরিকল্পনা ফ্রি, আর এই পেজে প্ল্যানার চেষ্টা করতে অ্যাকাউন্ট লাগবে না। পূর্ণ পণ্যে বুকিংয়ের মতো কিছু পার্টনার সেবার নিজস্ব ফি থাকতে পারে, তবে নিশ্চিত করার আগেই তা সবসময় দেখানো হবে।',
  },
  {
    question: 'How does the budget planner work?',
    answer:
      'You choose a total budget, and TripMate splits it across the main parts of a trip: transportation, accommodation, food, local transport, activities, and a small emergency reserve. The preview on this page uses sample proportions and sample prices to show the idea.',
    bnQuestion: 'বাজেট প্ল্যানার কীভাবে কাজ করে?',
    bnAnswer:
      'আপনি মোট বাজেট বেছে নেন, আর TripMate সেটি ভ্রমণের মূল খাতগুলোতে ভাগ করে: পরিবহন, থাকা, খাওয়া, স্থানীয় ঘোরাফেরা, কার্যকলাপ, আর ছোট্ট জরুরি রিজার্ভ। এই পেজের প্রিভিউ ধারণা দেখাতে নমুনা অনুপাত আর নমুনা দাম ব্যবহার করে।',
  },
  {
    question: 'Are transportation and hotel prices live?',
    answer:
      'No. Every price on this homepage is an illustrative estimate based on sample data. Live transport and hotel integrations are planned for a later stage. We label estimates clearly so you always know what is sample data.',
    bnQuestion: 'পরিবহন আর হোটেলের দাম কি লাইভ?',
    bnAnswer:
      'না। এই হোমপেজের প্রতিটি দাম নমুনা তথ্যের ভিত্তিতে তৈরি আনুমানিক হিসাব। লাইভ পরিবহন আর হোটেল ইন্টিগ্রেশন পরের ধাপের জন্য পরিকল্পিত। কোনটি নমুনা তথ্য তা যাতে সবসময় জানেন, সেজন্য আনুমানিক হিসাব স্পষ্টভাবে লেবেল করা হয়।',
  },
  {
    question: 'Can I plan a group trip?',
    answer:
      'Yes. Use the traveller counter in the trip planner to plan for up to 12 people. The estimate is calculated per person, so you can see both the total cost and what each traveller would pay.',
    bnQuestion: 'গ্রুপ ভ্রমণের পরিকল্পনা করা যায়?',
    bnAnswer:
      'হ্যাঁ। ভ্রমণ প্ল্যানারে ভ্রমণকারীর কাউন্টার ব্যবহার করে সর্বোচ্চ 12 জনের পরিকল্পনা করুন। হিসাব প্রতি জনের ভিত্তিতে করা হয়, তাই মোট খরচ আর প্রতি ভ্রমণকারীর অংশ দুটোই দেখতে পারবেন।',
  },
  {
    question: 'Can I modify my itinerary?',
    answer:
      'In the full product, yes — you will be able to add days, swap activities, change your stay, and rebalance the budget. This preview shows a sample itinerary so you can see how the experience is intended to work.',
    bnQuestion: 'আমার ভ্রমণসূচি বদলাতে পারি?',
    bnAnswer:
      'পূর্ণ পণ্যে হ্যাঁ — আপনি দিন যোগ করতে, কার্যকলাপ বদলাতে, থাকার জায়গা বদলাতে আর বাজেট সাজাতে পারবেন। এই প্রিভিউতে অভিজ্ঞতাটি কীভাবে কাজ করবে তা দেখাতে একটি নমুনা ভ্রমণসূচি দেওয়া আছে।',
  },
  {
    question: 'Does TripMate book tickets and hotels directly?',
    answer:
      'Not yet. This version does not process bookings or payments. The goal is to help you plan and compare first, then connect you to trusted booking partners when those integrations are ready.',
    bnQuestion: 'TripMate কি সরাসরি টিকিট আর হোটেল বুক করে?',
    bnAnswer:
      'এখনও না। এই সংস্করণ বুকিং বা পেমেন্ট প্রসেস করে না। লক্ষ্য হলো প্রথমে পরিকল্পনা আর তুলনা করতে সাহায্য করা, তারপর ইন্টিগ্রেশন প্রস্তুত হলে বিশ্বস্ত বুকিং পার্টনারদের সাথে যোগ করা।',
  },
]
