import type { AreaId, Label } from '../src/engine';

type Exp = Partial<Record<AreaId, Label | 'na'>>;
export interface Sample { id: string; text: string; expect: Exp }

/** Hand-written requests with hand-labelled answers. Written by the author, so treat results as a sanity check, not an independent score. */
export const SAMPLES: Sample[] = [
  { id: 'one-liner', text: 'Build a modern website quickly.',
    expect: { deliverable: 'confirmed', pages: 'missing', features: 'missing', deadline: 'unclear', budget: 'missing', content: 'missing' } },
  { id: 'logo', text: 'I need a logo for my coffee shop.',
    expect: { deliverable: 'confirmed', pages: 'na', features: 'na', deadline: 'missing', budget: 'missing', content: 'na' } },
  { id: 'ecommerce', text: 'We want an ecommerce website with 10 pages, payments through Razorpay, delivered by 15 February 2027. Budget is ₹80,000. We will provide all product photos.',
    expect: { deliverable: 'confirmed', pages: 'confirmed', features: 'confirmed', deadline: 'confirmed', budget: 'confirmed', content: 'confirmed', integrations: 'confirmed' } },
  { id: 'gym-app', text: 'Need a mobile app ASAP for gym members to book classes. Please use Flutter.',
    expect: { deliverable: 'confirmed', pages: 'missing', features: 'confirmed', deadline: 'unclear', budget: 'missing', content: 'missing' } },
  { id: 'portfolio', text: 'make me a portfolio site, 5 pages. I will send my photos. Budget 15k.',
    expect: { deliverable: 'confirmed', pages: 'confirmed', features: 'missing', deadline: 'missing', budget: 'confirmed', content: 'confirmed' } },
  { id: 'landing', text: 'Landing page for our SaaS launch on 3 March. Should have a signup form and pricing section. Content will be provided by marketing.',
    expect: { deliverable: 'confirmed', pages: 'confirmed', features: 'confirmed', deadline: 'confirmed', budget: 'missing', content: 'confirmed' } },
  { id: 'messy-chat', text: 'bro need landing page + logo + maybe a blog etc. cheap but high quality, urgent',
    expect: { deliverable: 'confirmed', pages: 'confirmed', features: 'missing', deadline: 'unclear', budget: 'unclear', content: 'missing' } },
  { id: 'api', text: 'Create a REST API for our inventory system using Python and PostgreSQL by end of next month.',
    expect: { deliverable: 'confirmed', pages: 'na', features: 'missing', deadline: 'confirmed', budget: 'missing', content: 'na' } },
  { id: 'airbnb', text: 'I want something like Airbnb but for pets. Simple, clean and easy to use.',
    expect: { deliverable: 'missing', pages: 'missing', features: 'missing', deadline: 'missing', budget: 'missing', content: 'missing' } },
  { id: 'poster', text: 'Design a poster for our college fest on 12 January. Theme is blue and gold.',
    expect: { deliverable: 'confirmed', pages: 'na', features: 'na', deadline: 'confirmed', budget: 'missing', content: 'missing', design: 'confirmed' } },
  { id: 'school', text: 'We need a website for our school. It should have admission form, fee payment, notices and a gallery. Hosting on AWS. Go live before 1 April. We\'ll write the content.',
    expect: { deliverable: 'confirmed', pages: 'missing', features: 'confirmed', deadline: 'confirmed', budget: 'missing', content: 'confirmed', hosting: 'confirmed' } },
  { id: 'chatbot', text: 'Looking for a chatbot for WhatsApp that answers FAQs in Hindi and English within 3 weeks, under $500.',
    expect: { deliverable: 'confirmed', pages: 'na', features: 'missing', deadline: 'confirmed', budget: 'confirmed', content: 'na' } },
];

