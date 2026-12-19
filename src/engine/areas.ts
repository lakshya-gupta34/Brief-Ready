import type { AreaResult, AreaId, Finding, Kind, Label } from './types';
import { matches } from './util';

const COLOR = /(?:#[0-9a-f]{3,6}\b|\b(?:red|blue|green|yellow|orange|purple|pink|black|grey|gray|teal|navy|maroon|gold|golden|silver|brown)\b)/gi;
const DESIGN_ASSET = /\b(?:brand\s*guidelines?|style\s*guide|figma|mock-?ups?|wireframes?|colou?r\s*(?:scheme|palette)|fonts?)\b/gi;
const DONE = /\b(?:done when|complete when|completed when|accept(?:ed|ance)?(?:\s+criteria)?|sign[- ]?off|approved by|success(?:ful)?(?:\s+(?:is|means|criteria))?|kpis?|launch(?:ed)? (?:when|once)|go[- ]live|going live|live by|final approval)\b/gi;
const AUDIENCE = /\b(?:customers?|students?|members?|patients?|employees|staff|parents|visitors|readers|shoppers|audience|end[- ]users?|clients?)\b/gi;
const REVISIONS = /\b(?:revisions?|rounds? of (?:changes|feedback|edits)|feedback|review (?:cycles?|rounds?)|iterations?)\b/gi;
const HOSTING = /\b(?:domain|hosting|hosted on|deploy(?:ment)?|maintenance|post[- ]launch|support after|ssl|server|godaddy|aws|vercel|netlify)\b/gi;
const SCOPE_OUT = /\b(?:out of scope|not included|not include|excluding|exclude|except|no need for|won[’']t need|don[’']t need|do not need|not required|later phase|phase\s*(?:2|two)|(?:remove|drop|skip|scrap|cancel)\s+(?:the\s+)?(?:\w+\s+)?(?:feature|section|page|part|idea)|nahi\s+chahiye|nahin\s+chahiye|mat\s+(?:banao|banana|lagao)|hata\s+(?:do|dena)|zaroorat\s+nahi|abhi\s+nahi)\b|नहीं चाहिए|अभी नहीं/gi;
const PROVIDER = /\b(?:razorpay|stripe|paypal|paytm|phonepe|upi|google analytics|google maps|mailchimp|twilio|firebase|zapier|hubspot|salesforce|zoho)\b/gi;
const CONTENT_WORDS = /content|copy|text|photo|image|logo|asset|data|material|brand|description|script|product|article|information|detail|catalog/i;
const INTEG = new Set(['Online payments', 'User accounts / login', 'Booking / scheduling', 'Chat / messaging', 'Analytics / reports', 'Notifications', 'Newsletter', 'Maps / location']);

type Sp = { quote: string; start: number; end: number } | null;
const W = { 1: 3, 2: 2, 3: 1 } as const;

export function evaluateAreas(text: string, f: Finding[]): AreaResult[] {
  const by = (k: Kind) => f.filter(x => x.kind === k);
  const tagged = (tag: string) => f.filter(x => x.tag === tag);
  const sp = (x?: Finding | null): Sp => (x && x.start !== null ? { quote: x.quote!, start: x.start, end: x.end! } : null);
  const first = (re: RegExp): Sp => matches(text, re)[0] ?? null;
  const delivs = by('deliverable');
  const dq = delivs.map(d => (d.quote || '').toLowerCase());
  const webish = delivs.length === 0 || dq.some(q => /web|site|page|store|shop|portal|platform|blog|portfolio|cms|dashboard|app/.test(q));
  const designOnly = delivs.length > 0 && dq.every(q => /logo|poster|brochure|presentation|video|newsletter|mock|wireframe|brand/.test(q));
  const contentApplies = webish || dq.some(q => /brochure|presentation|video|poster|newsletter|blog/.test(q));
  const designApplies = !(delivs.length > 0 && dq.every(q => /api|back-?end|script|plugin|software|chat-?bot|cms/.test(q)));
  const vague = (g: string) => by('vague').find(x => x.group === g);
  const feats = by('feature');

  const out: AreaResult[] = [];
  const mk = (id: AreaId, title: string, priority: 1 | 2 | 3, label: Label | 'na', s: Sp, note: string, question: string, why: string) =>
    out.push({ id, title, priority, label, quote: s ? s.quote : null, start: s ? s.start : null, end: s ? s.end : null, note, question, whyItMatters: why });

  mk('deliverable', 'What is being delivered', 1, delivs.length ? 'confirmed' : 'missing', sp(delivs[0]),
    delivs.length ? 'The client names what they want built.' : 'The request never says what should be built.',
    'What exactly should be delivered (website, app, logo…)? Please describe it in one sentence.', 'Without this, nothing else can be scoped.');

  const pg = tagged('pages')[0] || tagged('page')[0] || delivs.find(d => /landing\s+page/i.test(d.quote || ''));
  mk('pages', 'Pages or screens', 1, !webish ? 'na' : pg ? 'confirmed' : 'missing', sp(pg),
    pg ? (/landing/i.test(pg.quote || '') ? 'A landing page is a single page.' : 'Size of the site is stated.') : 'Number and names of pages or screens are not stated.',
    'How many pages or screens do you need, and which ones (for example Home, About, Contact)?', 'Page count drives most of the design and build time.');

  mk('features', 'Key features', 1, designOnly ? 'na' : feats.length ? 'confirmed' : 'missing', sp(feats[0]),
    feats.length ? `${feats.length} feature(s) named.` : 'No features are listed.',
    'Which features must be included in the first version? Please list the must-haves.', 'Features decide the effort and what “finished” means.');

  const resp = by('responsibility');
  const cr = resp.find(r => CONTENT_WORDS.test(r.quote || ''));
  mk('content', 'Who provides content', 2, !contentApplies ? 'na' : cr ? 'confirmed' : 'missing', sp(cr),
    cr ? 'The client says who handles content or assets.' : 'It is not said who provides the text, images or logo.',
    'Who will provide the text, images and logo: you or us? When can we expect them?', 'Late content is the most common cause of delay.');

  const dt = by('date')[0];
  const tv = vague('time');
  mk('deadline', 'Deadline', 1, dt ? 'confirmed' : tv ? 'unclear' : 'missing', sp(dt || tv),
    dt ? dt.note : tv ? 'Only vague timing words are used.' : 'No date or length of time is given.',
    tv && !dt ? `You wrote “${tv.quote}”. What exact date do you need it by?` : 'What is the exact date it needs to be delivered, and is there a hard launch date?',
    'A vague deadline is the biggest source of disagreement.');

  const bd = tagged('budget')[0];
  const cv = vague('cost');
  mk('budget', 'Budget and payment', 2, bd ? 'confirmed' : cv ? 'unclear' : 'missing', sp(bd || cv),
    bd ? 'An amount is stated.' : cv ? 'Only a cost word like “cheap” is used.' : 'No budget or payment terms are given.',
    cv && !bd ? `You wrote “${cv.quote}”. What budget range do you have in mind, and how would you like to pay?` : 'What is your budget (or budget range), and how would you like to pay (advance or milestones)?',
    'Price and scope must match before work starts.');

  const dn = first(DONE);
  mk('done', 'Definition of done', 2, dn ? 'confirmed' : 'missing', dn,
    dn ? 'The client says how completion is judged.' : 'Nothing says how we agree the work is finished.',
    'How will we agree the work is finished? For example, who signs it off and what must work?', 'Without it, “one more change” never ends.');

  const pf = tagged('platform')[0] || tagged('tech')[0];
  mk('platform', 'Devices and technology', 2, !webish && !designApplies ? 'na' : pf ? 'confirmed' : 'missing', sp(pf),
    pf ? 'A device or technology is named.' : 'No devices, browsers or technology are named.',
    'Which devices, browsers or technologies should it support or use (for example mobile, WordPress, React)?', 'Changes the tools and the testing needed.');

  const dsg = first(COLOR) || first(DESIGN_ASSET);
  const sv = vague('style') || vague('reference');
  mk('design', 'Look and feel', 3, !designApplies ? 'na' : dsg ? 'confirmed' : sv ? 'unclear' : 'missing', dsg || sp(sv),
    dsg ? 'Concrete colours or design assets are named.' : sv ? 'Only taste words or a reference are used.' : 'Nothing says what it should look like.',
    sv && !dsg ? `You wrote “${sv.quote}”. Can you share 2–3 examples or a brand guide so we match your taste?` : 'Do you have a logo, colours or a brand guide? Please share 2–3 sites you like.',
    'Taste is the top reason for repeated redesigns.');

  const au = first(AUDIENCE);
  mk('audience', 'Who will use it', 3, au ? 'confirmed' : 'missing', au,
    au ? 'The users are mentioned.' : 'The users are not mentioned.',
    'Who will use it (customers, staff, students…)? Roughly how many people?', 'Shapes the design and the load it must handle.');

  const rv = first(REVISIONS);
  mk('revisions', 'Revisions and feedback', 3, rv ? 'confirmed' : 'missing', rv,
    rv ? 'Revisions or feedback are mentioned.' : 'Nothing says how many changes are included.',
    'How many rounds of changes are included, and who gives the final feedback?', 'Prevents unlimited revisions.');

  const hs = first(HOSTING);
  mk('hosting', 'Hosting, domain and support', 3, !webish ? 'na' : hs ? 'confirmed' : 'missing', hs,
    hs ? 'Hosting, domain or support is mentioned.' : 'Hosting, domain and after-launch support are not mentioned.',
    'Do you already have a domain and hosting, and who looks after it after launch?', 'Launch day often stalls on this.');

  const needInt = feats.find(x => INTEG.has(x.title));
  const pv = first(PROVIDER);
  mk('integrations', 'Third-party services', 2, !needInt ? 'na' : pv ? 'confirmed' : 'unclear', pv || sp(needInt),
    !needInt ? '' : pv ? 'A provider is named.' : 'A feature needs an outside service, but none is named.',
    needInt && !pv ? `You mentioned “${needInt.quote}”. Which provider or service should we use?` : 'Which services should it connect to (payments, email, analytics, maps)?',
    'Each outside service adds cost, accounts and testing.');

  const so = first(SCOPE_OUT);
  mk('scope_out', 'What is not included', 3, so ? 'confirmed' : 'missing', so,
    so ? 'The client says what is out of scope.' : 'Nothing is said about what is excluded.',
    'Is there anything you do NOT want included in this version?', 'Stops scope creep later.');

  return out;
}

export function readiness(areas: AreaResult[]): { score: number; band: string } {
  let got = 0, total = 0;
  for (const a of areas) {
    if (a.label === 'na') continue;
    const w = W[a.priority];
    total += w;
    got += w * (a.label === 'confirmed' ? 1 : a.label === 'unclear' ? 0.35 : 0);
  }
  const score = total ? Math.round((got / total) * 100) : 0;
  const band = score >= 85 ? 'Ready to scope' : score >= 65 ? 'Almost there' : score >= 40 ? 'Needs clarification' : 'Not ready: clarify first';
  return { score, band };
}
