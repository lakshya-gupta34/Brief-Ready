import type { Analysis, Finding, Kind, Label, MlHint, Span, Unsure } from './types';
import { cap, matches, norm, overlaps, trimSpan } from './util';
import { FEATURES, REFERENCE, VAGUE_RE } from './lexicon';
import { evaluateAreas, readiness } from './areas';
import { detectTensions } from './tensions';

const EVENT_DEF = { group: 'time' as const, why: 'It depends on an event, but no date is given.', suggest: 'Give the exact date of the event or the delivery date.', ask: (t: string) => `You wrote “${t}”. What is the exact date?` };
export const SEP = '\n\n— Client reply —\n';

const DELIV = /\b(?:(?:web|mobile|android|ios|ecommerce|e-commerce|landing|portfolio|business|company|corporate|personal|telegram|whatsapp|discord|slack)\s+)?(?:web\s?site|(?:web)?site|web\s?app(?:lication)?|mobile\s+app(?:lication)?|app(?:lication)?|landing\s+page|dashboard|logo|brand(?:ing)?(?:\s+identity)?|api|back-?end|online\s+(?:store|shop)|e-?commerce(?:\s+(?:site|store|website))?|store|shop|blog|portfolio|cms|chat-?bot|plugin|prototype|wireframes?|mock-?ups?|poster|brochure|presentation|video|newsletter|software|platform|portal|game|extension|bot|script)s?\b/gi;
const GAP = '(?:(?!(?:for|of|in|on|at|to|with|by|from|about|that|which|who)\\b)[\\w\'-]+\\s+){0,4}';
const INTENT_BEFORE = new RegExp('\\b(?:build|create|make|design|develop|need|needs|want|wants|require|requires|launch|revamp|redesign|refresh|rebuild|upgrade|improve|update|get|order|looking\\s+for|set\\s*up|deliver|produce|prepare|write|code|implement)\\s+(?:me\\s+|us\\s+)?(?:(?:a|an|the|our|my|new|your)\\s+)?' + GAP + '$', 'i');
const SENT_START = /(?:^|[.!?\n:]|\+)\s*(?:(?:a|an|the|our|my|new|your)\s+)?$/i;
const LIST_BEFORE = /(?:\+|,|&|\band\b|\/|\bplus\b)\s*(?:(?:maybe|also|even|perhaps|possibly)\s+)?(?:(?:a|an|the|our|my|new)\s+)?(?:[\w-]+\s+){0,2}$/i;

const CAPABILITY = /\b(?:should|must|needs?\s+to|has\s+to|have\s+to)\s+(?:be\s+able\s+to\s+)?(?:allow|let|support|have|include|show|display|send|book|track|manage|upload|download|pay|search|view|see|create|edit|delete|add|share|log\s?in|sign\s+up|order|buy|filter|export|import|chat|message|notify)\b[^.;!?\n]{0,60}/gi;

const NUM = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)';
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATES = [
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b(?:,?\\s+\\d{4})?`, 'gi'),
  new RegExp(`\\b${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?`, 'gi'),
  /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g,
  /\bQ[1-4]\b(?:\s+\d{4})?/g,
];
const DURATION = new RegExp(`\\b(?:within|in|over|after)\\s+(?:the\\s+next\\s+)?(?:${NUM}|a couple of)\\s+(?:business\\s+|working\\s+)?(?:days?|weeks?|months?|hours?)\\b`, 'gi');
const RELATIVE = /\b(?:by|before|until|till)\s+(?:the\s+)?(?:end\s+of\s+(?:the\s+|next\s+|this\s+)?(?:day|week|month|year|quarter)|next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|tomorrow|tonight|this\s+(?:week|month|friday|weekend)|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/gi;

const BUDGET_SYMBOL = /(?:₹|\brs\.?|\binr|\$|\busd|€|£)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|crore|cr|million|m)?\b/gi;
const BUDGET_UNIT = /(?:\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|rupees|rupaye|rupay|dollars|usd|inr|hazaar|hazar|hajar|thousand)\b|\d[\d,]*\s?(?:हज़ार|हजार|लाख))/gi;
const BUDGET_BARE = /(?<=\b(?:pay|paying|budget|fee|price|cost)\s+(?:(?:is|of|around|about|approx\.?|roughly)\s+)*)\d[\d,]{3,}\b/gi;
const EVENT = /\b(?:before|by|until|ahead of|in time for)\s+(?:the\s+|our\s+|my\s+)?(?:[\w-]+\s+){0,2}(?:meeting|launch|event|festival|fest|conference|demo|exhibition|diwali|eid|holi|christmas|new year|wedding|season|sale|campaign)\b/gi;
const TECH = /\b(?:react(?:\.js)?|next\.?js|vue(?:\.js)?|angular|svelte|node(?:\.js)?|express|django|flask|fastapi|laravel|php|wordpress|woocommerce|shopify|wix|squarespace|webflow|flutter|react native|swift|kotlin|firebase|supabase|mongodb|mysql|postgres(?:ql)?|python|java|figma|aws|azure|google cloud|vercel|netlify)\b/gi;
const PLATFORM = /\b(?:android|ios|iphone|windows|macos|linux|chrome|safari|desktop|tablet|whatsapp)\b/gi;
const LANGUAGE = /\b(?:hindi|english|tamil|telugu|marathi|bengali|gujarati|urdu|spanish|french|german|arabic|multi-?lingual|bilingual)\b/gi;
const OTHER = /\b(?:gdpr|hipaa|wcag|accessib\w+|offline|real[- ]time|ssl|https|ad-?free|open[- ]source|white[- ]label|compliance)\b/gi;
const RESPONSIVE = /\b(?:responsive|mobile[- ]friendly|works? on mobile)\b/gi;
const PAGES_NUM = new RegExp(`\\b${NUM}\\s*(?:-\\s*)?(?:pages?|screens?)\\b`, 'gi');
const PAGES_NAMED = /\b(?:home|about(?: us)?|contact(?: us)?|pricing|services|products?|gallery|faq|blog|team|careers|testimonials)\s+page\b/gi;
const PAGES_SINGLE = /\b(?:single|one)[- ]page\b/gi;

const RESP: [RegExp, string][] = [
  [/\b(?:i|we|my\s+team|our\s+team|my\s+\w+|our\s+\w+|the\s+client|client)\s*(?:will|[’']ll|shall|can|am\s+going\s+to|are\s+going\s+to|would)\s+(?:also\s+)?(?:provide|send|share|supply|give|handle|arrange|take\s+care\s+of|manage|write|prepare|own|buy|pay|host|review|approve|test|maintain)\b[^.;!?\n]{0,60}/gi, 'Client'],
  [/\b(?:i|we)\s+(?:already\s+)?(?:have|got|own)\s+(?:a\s+|the\s+|our\s+|my\s+)?(?:logo|domain|hosting|content|photos?|images?|text|copy|brand\s*guidelines?|designs?|figma|data|assets|materials?)\b[^.;!?\n]{0,40}/gi, 'Client'],
  [/\b(?:content|copy|text|photos?|images?|logo|data|assets?|hosting|domain|materials?|scripts?|descriptions?|articles?|videos?)\s+(?:will\s+be|is|are|to\s+be)\s+(?:provided|supplied|sent|shared|handled|written|prepared|taken\s+care\s+of)\s+by\s+(?:the\s+|our\s+|my\s+)?\w+(?:\s+\w+)?/gi, 'Client'],
  [/\byou\s+(?:will|should|must|need\s+to|needs\s+to|have\s+to|[’']ll)\s+[^.;!?\n]{3,60}/gi, 'Builder'],
];

export function analyze(text: string, replyStart: number | null = null, hints: MlHint[] = []): Analysis {
  const raw: Finding[] = [];
  let n = 0;
  const add = (kind: Kind, label: Label, title: string, sp: Span | null, note: string, confidence: number, extra: Partial<Finding> = {}) => {
    const f: Finding = {
      id: `${kind}-${n++}`, kind, label, title, quote: sp ? sp.quote : null, start: sp ? sp.start : null, end: sp ? sp.end : null,
      note, confidence, source: 'rules', origin: sp && replyStart !== null && sp.start >= replyStart ? 'reply' : 'request', ...extra,
    };
    raw.push(f);
    return f;
  };
  const taken = (sp: Span, kinds: Kind[]) => raw.some(f => kinds.includes(f.kind) && f.start !== null && overlaps(sp, { start: f.start, end: f.end! }));

  // Deliverables
  const accepted: Span[] = [];
  const seenD = new Set<string>();
  for (const s of matches(text, DELIV)) {
    const key = norm(s.quote).split(' ').pop()!;
    if (seenD.has(key)) continue;
    const before = text.slice(Math.max(0, s.start - 70), s.start);
    const okIntent = INTENT_BEFORE.test(before) || SENT_START.test(before);
    const okList = LIST_BEFORE.test(before) && accepted.some(a => s.start > a.end && s.start - a.end <= 40);
    if (!okIntent && !okList) continue;
    seenD.add(key);
    accepted.push(s);
    add('deliverable', 'confirmed', cap(s.quote), s, 'Named directly by the client.', 0.9);
  }

  // Features
  for (const [name, re] of FEATURES) {
    const s = matches(text, re)[0];
    if (!s) continue;
    if (seenD.has(norm(s.quote).split(' ').pop()!) || taken(s, ['deliverable', 'feature'])) continue;
    add('feature', 'confirmed', name, s, 'Feature the client mentioned.', 0.85);
  }
  for (const c of matches(text, CAPABILITY)) {
    const s = trimSpan(text, c);
    if (taken(s, ['feature', 'deliverable'])) continue;
    add('feature', 'confirmed', `Capability: ${cap(s.quote)}`, s, 'Behaviour the client asked for.', 0.75);
  }

  // Constraints
  const cons = (re: RegExp, title: (q: string) => string, tag: string, note: string, cap1 = 3, min = 0) => {
    const seen = new Set<string>();
    for (const s of matches(text, re)) {
      const k = norm(s.quote);
      if (seen.has(k) || seen.size >= cap1) continue;
      if (min && s.quote.length < min) continue;
      seen.add(k);
      add('constraint', 'confirmed', title(s.quote), s, note, 0.85, { tag });
    }
  };
  cons(PAGES_NUM, q => `Size: ${q}`, 'pages', 'Number of pages or screens.', 1);
  cons(PAGES_NAMED, q => `Page: ${cap(q)}`, 'page', 'A named page.', 6);
  cons(PAGES_SINGLE, q => `Size: ${q}`, 'pages', 'A single page.', 1);
  cons(BUDGET_SYMBOL, q => `Budget: ${q}`, 'budget', 'Amount stated by the client.', 1);
  if (!raw.some(f => f.tag === 'budget')) {
    for (const s of matches(text, BUDGET_UNIT)) {
      const around = text.slice(Math.max(0, s.start - 80), s.end + 40);
      if (/budget|pay|price|cost|charge|rate|fee|spend|afford|worth/i.test(around)) { add('constraint', 'confirmed', `Budget: ${s.quote}`, s, 'Amount stated by the client.', 0.8, { tag: 'budget' }); break; }
    }
  }
  if (!raw.some(f => f.tag === 'budget')) {
    const b = matches(text, BUDGET_BARE)[0];
    if (b) add('constraint', 'confirmed', `Budget: ${b.quote}`, b, 'Amount stated by the client (currency not named).', 0.7, { tag: 'budget' });
  }
  cons(TECH, q => `Technology: ${cap(q)}`, 'tech', 'Technology the client asked for.', 4);
  cons(PLATFORM, q => `Platform: ${cap(q)}`, 'platform', 'Platform or device named.', 3);
  cons(RESPONSIVE, q => `Responsive: ${q}`, 'platform', 'Must work on mobile.', 1);
  cons(LANGUAGE, q => `Language: ${cap(q)}`, 'language', 'Language requirement.', 3);
  cons(OTHER, q => `Requirement: ${cap(q)}`, 'other', 'Other requirement stated.', 3);

  // Dates
  const dateSpans: Span[] = [];
  const pushDate = (s: Span, note: string, explicit: boolean) => {
    const pre = /(?:\b(?:by|before|until|till|on|from|after|due(?:\s+on)?)\s+)$/i.exec(text.slice(Math.max(0, s.start - 14), s.start));
    const start = pre ? s.start - pre[0].length : s.start;
    const sp = { start, end: s.end, quote: text.slice(start, s.end) };
    if (dateSpans.some(d => overlaps(d, sp))) return;
    dateSpans.push(sp);
    add('date', 'confirmed', `Date: ${sp.quote}`, sp, note, explicit ? 0.9 : 0.7, { tag: explicit ? 'explicit' : 'relative' });
  };
  for (const re of DATES) for (const s of matches(text, re)) pushDate(s, 'Calendar date stated.', true);
  for (const s of matches(text, RELATIVE)) pushDate(s, 'Relative date: counted from when the message was sent.', false);
  for (const s of matches(text, DURATION)) pushDate(s, 'A length of time, but the start date is not stated.', false);

  // Responsibilities
  const respSpans: Span[] = [];
  for (const [re, role] of RESP) {
    for (const m of matches(text, re)) {
      const s = trimSpan(text, m);
      if (respSpans.some(r => overlaps(r, s))) continue;
      respSpans.push(s);
      add('responsibility', 'confirmed', `${role}: ${cap(s.quote)}`, s, role === 'Client' ? 'Something the client will do or has.' : 'Something the client expects the builder to do.', 0.8, { tag: role.toLowerCase() });
    }
  }

  // Vague wording
  const vague: { s: Span; def: { group: any; why: string; suggest: string; ask: (t: string) => string } }[] = [];
  for (const { d, re } of VAGUE_RE) for (const s of matches(text, re)) vague.push({ s, def: d });
  for (const s of matches(text, REFERENCE.re)) vague.push({ s, def: REFERENCE });
  for (const s of matches(text, EVENT)) if (!dateSpans.some(d => overlaps(d, s))) vague.push({ s, def: EVENT_DEF });
  vague.sort((a, b) => (b.s.end - b.s.start) - (a.s.end - a.s.start));
  const keep: typeof vague = [];
  for (const v of vague) if (!keep.some(k => overlaps(k.s, v.s))) keep.push(v);
  keep.sort((a, b) => a.s.start - b.s.start);
  for (const { s, def } of keep) {
    add('vague', 'unclear', `“${s.quote}” is vague`, s, def.why, 0.8, { group: def.group, suggestion: def.suggest, ask: def.ask(s.quote) });
  }

  // Decision areas
  const areas = evaluateAreas(text, raw);
  // On-device model hints. They may only raise "Missing" to "Unclear" or add an "Unclear" vague word. They never create "Confirmed".
  const unsure: Unsure[] = [];
  for (const h of [...hints].sort((a, b) => b.prob - a.prob)) {
    if (h.unsure) { unsure.push({ areaId: h.areaId, title: h.areaId === 'vague' ? 'Possibly vague wording' : (areas.find(x => x.id === h.areaId)?.title ?? h.areaId), start: h.start, end: h.end, quote: h.quote, prob: h.prob }); continue; }
    const pct = Math.round(h.prob * 100);
    if (h.areaId === 'vague') {
      const cs = h.cs ?? h.start, ce = h.ce ?? h.end; // the rules already flagged a word in this sentence? then do not add a second one
      if (raw.some(f => f.kind === 'vague' && f.start !== null && f.start >= cs && f.start < ce)) continue;
      add('vague', 'unclear', `“${h.quote}” may be vague`, { start: h.start, end: h.end, quote: h.quote }, `The on-device model thinks this wording is subjective or open-ended (${pct}% sure).`, h.prob,
        { source: 'model', tag: 'model', suggestion: 'Replace it with something measurable.', ask: `You wrote “${h.quote}”. Can you describe exactly what you mean?` });
      continue;
    }
    const a = areas.find(x => x.id === h.areaId);
    if (!a || a.label !== 'missing') continue;
    a.label = 'unclear'; a.quote = h.quote; a.start = h.start; a.end = h.end;
    a.note = `The on-device model thinks this sentence may cover it (${pct}% sure), but the rules could not verify it.`;
    a.question = `You wrote “${h.quote.length > 90 ? h.quote.slice(0, 90) + '…' : h.quote}”. Can you confirm it in exact terms? (${a.title})`;
    a.model = { prob: h.prob, why: h.why };
  }
  for (const a of areas) {
    if (a.label === 'na' || a.label === 'confirmed') continue;
    const sp = a.quote !== null && a.start !== null ? { start: a.start, end: a.end!, quote: a.quote } : null;
    add('decision', a.label, a.label === 'missing' ? `${a.title}: not stated` : `${a.title}: not clear`, sp, a.note, a.model ? a.model.prob : 0.9, { areaId: a.id, ...(a.model ? { source: 'model' as const } : {}) });
  }

  const findings = raw.sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9) || a.id.localeCompare(b.id));
  const tensions = detectTensions(text, findings);
  const { score, band } = readiness(areas);
  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  for (const f of findings) counts[f.label]++;
  const sepLen = SEP.length;
  return {
    text, originalText: replyStart !== null ? text.slice(0, replyStart - sepLen) : text,
    replyText: replyStart !== null ? text.slice(replyStart) : '', replyStart,
    findings, areas, tensions, readiness: score, band, counts,
    vagueCount: findings.filter(f => f.kind === 'vague').length, usedModel: hints.length > 0, unsure: dedupeUnsure(unsure, areas),
    wordCount: (text.match(/\S+/g) || []).length,
  };
}

/** "Not sure" sentences: only where the rules found nothing for that area, one entry per sentence, strongest first. */
function dedupeUnsure(list: Unsure[], areas: { id: string; label: string }[]): Unsure[] {
  const seen = new Set<string>();
  const out: Unsure[] = [];
  for (const u of [...list].sort((a, b) => b.prob - a.prob)) {
    if (u.areaId !== 'vague' && areas.find(a => a.id === u.areaId)?.label === 'confirmed') continue;
    const k = `${u.start}:${u.end}`;
    if (seen.has(k)) continue;
    seen.add(k); out.push(u);
  }
  return out.sort((a, b) => a.start - b.start).slice(0, 8);
}
