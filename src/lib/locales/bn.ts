import type { en } from './en'

// Standard bn-BD copy. Missing keys intentionally fall back to English
// (see resolve() in ../i18n.tsx) until the page sweep translates them.
export const bn: Partial<typeof en> = {
  'nav.home': 'হোম',
  'nav.explore': 'ঘুরে দেখুন',
  'nav.guides': 'গাইড',
  'nav.destinations': 'গন্তব্য',
  'nav.planTrip': 'ভ্রমণ পরিকল্পনা',
  'nav.howItWorks': 'কীভাবে কাজ করে',
  'nav.aboutUs': 'আমাদের সম্পর্কে',
  'footer.explore': 'ঘুরে দেখুন',
  'footer.plan': 'পরিকল্পনা',
  'footer.company': 'কোম্পানি',
  'footer.travelGuide': 'ভ্রমণ গাইড',
  'footer.contact': 'যোগাযোগ',
  'footer.faqs': 'সাধারণ জিজ্ঞাসা',
  'hero.statDestinations': 'বিখ্যাত গন্তব্য',
  'hero.statCosts': 'খরচের হিসাব',
  'hero.statTravellers': 'প্রতি পরিকল্পনায় ভ্রমণকারী',
  'hero.costTransport': 'পরিবহন',
  'hero.costStayFood': 'থাকা ও খাওয়া',
  'hero.costGettingAround': 'ঘোরাফেরা',
  'auth.fullName': 'পুরো নাম',
  'auth.email': 'ইমেইল ঠিকানা',
  'auth.password': 'পাসওয়ার্ড',
  'auth.confirmPassword': 'পাসওয়ার্ড নিশ্চিত করুন',
  'auth.login': 'লগ ইন',
  'auth.createAccount': 'অ্যাকাউন্ট তৈরি করুন',
  'auth.newToTripMate': 'TripMate-এ নতুন?',
  'auth.alreadyHaveAccount': 'ইতিমধ্যে অ্যাকাউন্ট আছে?',
  'auth.forgotPassword': 'পাসওয়ার্ড ভুলে গেছেন?',
}
