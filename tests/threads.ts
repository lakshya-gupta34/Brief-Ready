// 15 labelled conversations. "expect" lists every change or clash the engine must report and nothing else.
export interface ThreadCase { name: string; text: string; expect: { type: 'changed' | 'added' | 'removed' | 'clash'; topic: string }[]; clients?: string[] }

export const THREADS: ThreadCase[] = [
  { name: 'WhatsApp: budget raised', expect: [{ type: 'changed', topic: 'budget' }],
    text: `10/02/26, 11:00 am - Dr. Mehta: Hello, I need a website for my dental clinic. Budget is ₹20,000.
10/02/26, 11:10 am - You: Sure. Which pages do you want?
10/02/26, 11:15 am - Dr. Mehta: Home, about and contact page.
12/02/26, 9:00 am - Dr. Mehta: Actually I have increased the budget, make it ₹30,000.` },
  { name: 'WhatsApp: deadline moved', expect: [{ type: 'changed', topic: 'deadline' }],
    text: `[05/03/2026, 10:00:12] Sneha: We need a landing page for our yoga studio, ready by 10 March.
[05/03/2026, 10:04:40] You: That is tight but possible.
[08/03/2026, 18:20:01] Sneha: Update: the launch is postponed, now we need it by 25 March.` },
  { name: 'WhatsApp: feature added and another dropped', expect: [{ type: 'added', topic: 'feature' }, { type: 'removed', topic: 'feature' }],
    text: `1/4/26, 9:00 AM - Karan: Build me an online store for my shoes. It needs login, a gallery and online payments.
1/4/26, 9:20 AM - You: Noted.
3/4/26, 7:00 PM - Karan: Also add a blog.
4/4/26, 7:05 PM - Karan: No need for the gallery, remove it.` },
  { name: 'WhatsApp: two budgets, no sign which is right', expect: [{ type: 'clash', topic: 'budget' }],
    text: `20/06/26, 10:00 - Nisha: I want a portfolio website. I can pay ₹15,000 for it.
20/06/26, 10:30 - You: Do you have the content ready?
20/06/26, 10:45 - Nisha: Yes. My budget is ₹45,000 for the whole thing.` },
  { name: 'Email: budget revised', expect: [{ type: 'changed', topic: 'budget' }],
    text: `From: Priya Nair <priya@example.com>
Subject: Website for our NGO
Date: Mon, 5 Oct 2026

Hello, we need a website for our NGO. Our budget is ₹50,000 and we need it by 30 November.

From: Arjun <arjun@studio.in>
Subject: Re: Website for our NGO
Date: Mon, 5 Oct 2026

Thanks Priya. I will send a quote tomorrow.

From: Priya Nair <priya@example.com>
Subject: Re: Website for our NGO
Date: Wed, 7 Oct 2026

Correction: the budget is now ₹65,000.` },
  { name: 'Chat: page count changed, and a blog is added', expect: [{ type: 'changed', topic: 'pages' }, { type: 'added', topic: 'feature' }],
    text: `Amit: We want a company website with 5 pages.
Dev: Okay, which pages?
Amit: Home, services, team, contact, careers.
Dev: Fine.
Amit: On second thought, make it 8 pages, we need a blog and FAQ too.` },
  { name: 'Control: nothing changes', expect: [],
    text: `7/7/26, 10:00 AM - Ravi: Need a mobile app for my gym members. They should be able to book classes. Budget ₹80,000.
7/7/26, 10:05 AM - You: Android, iOS or both?
7/7/26, 10:07 AM - Ravi: Both. Ready by 15 September.
7/7/26, 10:10 AM - You: Okay, I will send a plan.
8/7/26, 9:00 AM - Ravi: Great, thanks.` },
  { name: 'Technology switched', expect: [{ type: 'changed', topic: 'technology' }],
    text: `2/8/26, 4:00 PM - Meera: I need a small shop website built in WordPress.
2/8/26, 4:10 PM - You: Sure.
5/8/26, 4:00 PM - Meera: Instead of WordPress, please use Shopify.` },
  { name: 'Hinglish: budget changed', expect: [{ type: 'changed', topic: 'budget' }],
    text: `3/9/26, 8:00 pm - Sunil: bhai mujhe apni dukaan ke liye website chahiye. budget 25 hazaar hai.
3/9/26, 8:10 pm - You: ok bhai.
6/9/26, 8:00 pm - Sunil: ab budget 40 hazaar kar do, kuch features aur chahiye.` },
  { name: 'Feature dropped then asked again', expect: [{ type: 'removed', topic: 'feature' }, { type: 'clash', topic: 'feature' }],
    text: `1/10/26, 9:00 AM - Tina: I want a site for my salon with a gallery and booking.
2/10/26, 9:00 AM - Tina: Skip the booking for now.
9/10/26, 9:00 AM - Tina: Hmm, we do need booking on the site.` },
  { name: 'Two launch dates, no explanation', expect: [{ type: 'clash', topic: 'deadline' }],
    text: `4/11/26, 10:00 AM - Vikram: We want an ecommerce site live on 20 December.
4/11/26, 10:05 AM - You: Understood.
9/11/26, 10:00 AM - Vikram: The launch has to be 5 January.` },
  { name: 'Extra deliverable added', expect: [{ type: 'added', topic: 'deliverable' }],
    text: `1/12/26, 9:00 AM - Farah: Please build a website for my boutique.
1/12/26, 9:05 AM - You: Will do.
4/12/26, 9:00 AM - Farah: Can you also design a logo for us?` },
  { name: 'Several changes at once', expect: [{ type: 'changed', topic: 'budget' }, { type: 'added', topic: 'feature' }, { type: 'added', topic: 'feature' }, { type: 'changed', topic: 'deadline' }],
    text: `1/1/27, 9:00 AM - Omar: I need a website for my travel agency with a contact form. Budget ₹30,000, deadline 1 March.
2/1/27, 9:00 AM - You: Got it.
10/1/27, 9:00 AM - Omar: We also need online payments and live chat. So the budget now is ₹50,000.
12/1/27, 9:00 AM - Omar: And please move the deadline to 20 March.` },
  { name: 'Control: the builder quotes a different price', expect: [],
    text: `5/2/27, 3:00 PM - Lata: I need a website for my bakery. My budget is ₹30,000.
5/2/27, 3:10 PM - You: My quote is ₹50,000 for the full site, ₹35,000 for a basic one.
5/2/27, 3:15 PM - Lata: Basic is fine.` },
  { name: 'Control: dates for other things are not a deadline change', expect: [],
    text: `9/3/27, 11:00 AM - Zoya: We need a website for our school fest. It has to be live by 20 April.
9/3/27, 11:05 AM - You: Please send photos and the logo.
9/3/27, 11:07 AM - Zoya: I will send the photos on 5 March and the logo by 8 March.` },
];
