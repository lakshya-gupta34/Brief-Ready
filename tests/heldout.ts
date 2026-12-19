import type { Sample } from './samples';

/** Written AFTER the engine and the first benchmark were finished, to see how it copes with wording it was not built around. */
export const HELDOUT: Sample[] = [
  { id: 'yoga', text: 'Hi, can you make a wordpress site for my yoga studio? Around 6 pages, need class booking, I have the logo. Please deliver within 2 weeks. My budget is 30,000 rupees.',
    expect: { deliverable: 'confirmed', pages: 'confirmed', features: 'confirmed', deadline: 'confirmed', budget: 'confirmed', content: 'confirmed' } },
  { id: 'dashboard', text: 'We need a dashboard to track sales for our team. Should show weekly revenue and top products. Need it before the board meeting.',
    expect: { deliverable: 'confirmed', pages: 'missing', features: 'confirmed', deadline: 'unclear', budget: 'missing' } },
  { id: 'brochure', text: 'Looking for someone to design a brochure for our clinic. A4, two sides, in English and Hindi. We need 500 copies printed by Diwali.',
    expect: { deliverable: 'confirmed', pages: 'na', features: 'na', deadline: 'unclear', budget: 'missing', content: 'missing' } },
  { id: 'telegram', text: 'Create a Telegram bot that reminds students about assignment deadlines. Python is fine. Hosting is on our server. No budget yet.',
    expect: { deliverable: 'confirmed', features: 'confirmed', deadline: 'missing', budget: 'missing' } },
  { id: 'refresh', text: 'We would like to refresh our existing website. New homepage, faster loading, and a contact form. Should be done by 5th May 2027.',
    expect: { deliverable: 'confirmed', features: 'confirmed', deadline: 'confirmed', budget: 'missing' } },
  { id: 'videos', text: 'Need 3 explainer videos, 60 seconds each, in Hindi, for Instagram. Script will be provided by us. Delivery in 10 days. Pay 15000 on delivery.',
    expect: { deliverable: 'confirmed', pages: 'na', deadline: 'confirmed', budget: 'confirmed', content: 'confirmed' } },
  { id: 'candles', text: 'Make an online store for handmade candles with Shopify. Around 20 products. Payments via Razorpay. Launch on 1 November 2027. Budget ₹40,000. I will write product descriptions.',
    expect: { deliverable: 'confirmed', pages: 'missing', features: 'confirmed', deadline: 'confirmed', budget: 'confirmed', content: 'confirmed' } },
  { id: 'lawfirm', text: 'Website for a law firm. Professional look, 4 pages: home, about, practice areas and contact. Deadline: 30 June. No budget limit.',
    expect: { deliverable: 'confirmed', pages: 'confirmed', features: 'missing', deadline: 'confirmed', budget: 'unclear' } },
];
