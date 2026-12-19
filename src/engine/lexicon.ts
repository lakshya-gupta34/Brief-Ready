import type { VagueGroup } from './types';
import { esc } from './util';

export interface VagueDef {
  group: VagueGroup; words: string[]; why: string; suggest: string; priority: 1 | 2 | 3; ask: (t: string) => string;
}

export const VAGUE: VagueDef[] = [
  { group: 'time', priority: 1, why: 'No fixed date or length of time.',
    suggest: 'Replace it with an exact date, for example “live by 20 January”.',
    ask: t => `You wrote “${t}”. What exact date do you need it by?`,
    words: ['quickly', 'quick', 'fast', 'asap', 'as soon as possible', 'soon', 'urgent', 'urgently', 'immediately', 'right away', 'shortly', 'at the earliest', 'as early as possible', 'in no time'] },
  { group: 'style', priority: 2, why: 'A matter of taste, so two people picture different designs.',
    suggest: 'Share 2–3 example sites, colours or a brand guide.',
    ask: t => `What does “${t}” look like to you? Can you share 2–3 example sites or a brand guide?`,
    words: ['modern', 'sleek', 'clean', 'minimal', 'minimalist', 'professional', 'attractive', 'beautiful', 'nice', 'cool', 'stylish', 'elegant', 'eye-catching', 'stunning', 'fancy', 'trendy', 'good-looking', 'premium', 'high-end', 'look good', 'looks good'] },
  { group: 'ease', priority: 2, why: 'There is no way to tell how much work “simple” means.',
    suggest: 'List the exact features and pages instead.',
    ask: t => `By “${t}”, do you mean fewer features or an easier experience? Which features are must-haves?`,
    words: ['simple', 'easy', 'easy to use', 'user-friendly', 'intuitive', 'basic', 'lightweight', 'not complicated', 'straightforward'] },
  { group: 'quality', priority: 3, why: 'It cannot be checked when the work is finished.',
    suggest: 'State a measurable target, for example “loads in under 3 seconds” or “supports 1,000 users”.',
    ask: t => `How will we know it is “${t}”? Is there a measurable target?`,
    words: ['high quality', 'best', 'best-in-class', 'top quality', 'top-notch', 'world-class', 'robust', 'powerful', 'scalable', 'secure', 'reliable', 'flexible', 'awesome', 'amazing'] },
  { group: 'size', priority: 2, why: 'No actual number is given.',
    suggest: 'Give a number or a list.',
    ask: t => `How many exactly when you say “${t}”?`,
    words: ['a few', 'several', 'many', 'lots of', 'a lot of', 'a couple of'] },
  { group: 'cost', priority: 1, why: 'No amount is mentioned.',
    suggest: 'State a budget or a range.',
    ask: t => `What budget range do you have in mind when you say “${t}”?`,
    words: ['cheap', 'affordable', 'low budget', 'reasonable', 'budget-friendly', 'not too expensive', 'low cost', 'low-cost', 'no budget limit', 'no limit', 'unlimited budget', 'flexible budget', 'open budget'] },
  { group: 'open', priority: 2, why: 'An open-ended list hides extra work.',
    suggest: 'List everything that is included and say what is not.',
    ask: t => `You ended a list with “${t}”. What else is included, exactly?`,
    words: ['etc', 'and so on', 'and more', 'and stuff', 'anything else', 'whatever', 'things like that', 'or something'] },
  { group: 'uncertain', priority: 2, why: 'The client is not sure, so this may change later.',
    suggest: 'Decide whether it is in or out of scope.',
    ask: t => `You wrote “${t}”. Is this in or out of scope for this version?`,
    words: ['maybe', 'perhaps', 'possibly', 'not sure', 'we will see', 'tbd', 'if possible', 'if needed', 'might'] },
];

const toRe = (words: string[]) =>
  new RegExp('\\b(?:' + [...words].sort((a, b) => b.length - a.length)
    .map(w => w.split(/[\s-]+/).map(esc).join('[\\s-]+')).join('|') + ')(?![\\w-])', 'gi');

export const VAGUE_RE = VAGUE.map(d => ({ d, re: toRe(d.words) }));

export const REFERENCE = {
  group: 'reference' as const, priority: 2 as const,
  why: 'An example can mean the look, the features, or both.',
  suggest: 'Say which part of the example you want.',
  ask: (t: string) => `You mentioned “${t}”. Which parts should we copy: the look, the features, or both?`,
  re: /\b(?:similar to|something like|inspired by|same as|just like|like)\s+(?:the\s+)?[A-Z][A-Za-z0-9.]*/g,
};

export const FEATURES: [string, RegExp][] = [
  ['User accounts / login', /\b(?:log-?in|sign[- ]?(?:up|in)|registration|authentication|user accounts?)\b/i],
  ['Online payments', /\b(?:payments?|pay online|checkout|upi|razorpay|stripe|paypal|paytm|phonepe|credit card|net banking)\b/i],
  ['Ordering / cart', /\b(?:online order(?:ing)?|order(?:ing)? system|shopping cart|add to cart|cart|product catalog(?:ue)?)\b/i],
  ['Booking / scheduling', /\b(?:book(?:ing)?s?|appointments?|reservations?|schedul(?:e|ing))\b/i],
  ['Search / filters', /\b(?:search|filters?|sorting)\b/i],
  ['Admin panel', /\b(?:admin(?: panel| dashboard)?|content management|manage (?:content|products|users))\b/i],
  ['Forms', /\b(?:contact form|enquiry form|inquiry form|lead form|[\w-]+ form|forms?)\b/i],
  ['Blog / articles', /\b(?:blog|articles?|news section)\b/i],
  ['Gallery', /\b(?:gallery|photo gallery|image slider|carousel)\b/i],
  ['Notifications', /\b(?:notifications?|push alerts?|email alerts?|remind(?:s|ers?)?|sms)\b/i],
  ['Chat / messaging', /\b(?:live chat|chat|messaging)\b/i],
  ['Analytics / reports', /\b(?:analytics|reporting|statistics)\b/i],
  ['SEO', /\b(?:seo|search engine optimi[sz]ation)\b/i],
  ['Maps / location', /\b(?:google maps?|maps?|store locator)\b/i],
  ['Reviews / ratings', /\b(?:reviews?|ratings?|testimonials?)\b/i],
  ['Newsletter', /\b(?:newsletter|mailing list)\b/i],
  ['File upload / download', /\b(?:upload|file sharing|downloads?)\b/i],
  ['Dark mode', /\bdark mode\b/i],
  ['AI / recommendations', /\b(?:ai|machine learning|recommendations?)\b/i],
];
